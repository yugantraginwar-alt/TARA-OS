'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, VolumeX, Square, Sparkles, Clock } from 'lucide-react';

// Backend API base URL
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function VoicePage() {

  const { aiState, setAiState } = useTaraStore();
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [time, setTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const speakerOnRef = useRef<boolean>(true);
  const isRecordingRef = useRef<boolean>(false);
  const isStartingRef = useRef<boolean>(false);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [taraResponse, setTaraResponse] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.load();
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  useEffect(() => {
    speakerOnRef.current = speakerOn;
  }, [speakerOn]);


  // Timer handling while recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => setTime((p) => p + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Helper: start a new voice session on backend
  const startVoiceSession = async (): Promise<string> => {


    const res = await fetch(`${API_BASE}/voice/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!res.ok) {
      console.error('Failed response', res.status);
      throw new Error('Failed to start voice session');
    }
    const data = await res.json();

    setSessionId(data.session_id);
    sessionIdRef.current = data.session_id;

    return data.session_id;
  };

  // Helper: stop voice session on backend
  const stopVoiceSession = async (id: string) => {
    await fetch(`${API_BASE}/voice/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: id }),
    });
    setSessionId(null);
    sessionIdRef.current = null;
  };

  // Start recording and backend session
  const startRecording = async () => {
    if (isRecordingRef.current || isStartingRef.current) {
      console.warn('startRecording: already recording or starting process');
      return;
    }
    isStartingRef.current = true;

    try {
      const id = await startVoiceSession();


      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });



      let options: MediaRecorderOptions = {};
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          options = { mimeType: 'audio/webm;codecs=opus' };
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          options = { mimeType: 'audio/webm' };
        }
      }
      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];


      recorder.onstart = () => {

      };

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);

        } else {
          console.warn('[STEP 6 WARN] ondataavailable fired with 0 bytes');
        }
      };

      recorder.onstop = async () => {


        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });


        await uploadAudio(blob);

        // Cleanup media tracks
        stream.getTracks().forEach((t) => {
          t.stop();

        });
        mediaRecorderRef.current = null;
        await stopVoiceSession(id);
      };

      recorder.onerror = (e: any) => {
        console.error('[STEP 4 ERROR] MediaRecorder error:', e.error || e);
      };


      recorder.start(250);

      
      isRecordingRef.current = true;
      setIsRecording(true);
      setAiState('listening');

    } catch (err) {
      console.error('[PIPELINE ERROR] Error starting recording:', err);
    } finally {
      isStartingRef.current = false;
    }
  };

  useEffect(() => {
    if (aiState === 'listening' && !isRecordingRef.current && !isStartingRef.current) {

      startRecording();
    }
  }, [aiState]);

  // Stop recording manually
  const stopRecording = () => {

    isRecordingRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {

      mediaRecorderRef.current.stop();
    } else {
      console.warn('stopRecording: recorder is null or inactive');
    }
    setIsRecording(false);
    setAiState('idle');
  };

  // Upload recorded audio to backend endpoints
  const uploadAudio = async (blob: Blob) => {

    const activeSessionId = sessionIdRef.current || 'default';


    const form = new FormData();
    form.append('session_id', activeSessionId);
    form.append('file', blob, 'audio.webm');

    try {
      setAiState('thinking');

      // 1. Step 10: Call /voice/transcribe endpoint

      const transcribeRes = await fetch(`${API_BASE}/voice/transcribe`, {
        method: 'POST',
        body: form,
      });

      if (transcribeRes.ok) {
        const transcribeData = await transcribeRes.json();

        if (transcribeData.text) {
          setLastTranscript(transcribeData.text);
        }
      }

      // 2. Step 10: Call /voice/live endpoint for conversation & TTS

      const liveRes = await fetch(`${API_BASE}/voice/live`, {
        method: 'POST',
        body: form,
      });


      if (!liveRes.ok) throw new Error(`Live voice request failed with status ${liveRes.status}`);
      const data = await liveRes.json();

      
      if (data.transcription) {
        setLastTranscript(data.transcription);
      }
      if (data.response) {
        setTaraResponse(data.response);
      }

      // Play synthesized audio if speaker is on
      if (speakerOnRef.current && data.audio_url) {
        const fullAudioUrl = data.audio_url.startsWith('http') ? data.audio_url : `${API_BASE}${data.audio_url}`;

        setAiState('speaking');
        if (audioRef.current) {
          audioRef.current.src = fullAudioUrl;
          audioRef.current.play()
            .then(() => {

            })
            .catch((err) => {
              console.error('[AUDIO PLAY ERROR] Playback failed/rejected:', err);
            });
          audioRef.current.onended = () => {

            setAiState('completed');
          };
        } else {
          const audio = new Audio(fullAudioUrl);
          audio.play().catch(e => console.error('Fallback audio play failed:', e));
          audio.onended = () => setAiState('completed');
        }
      } else {
        setAiState('completed');
      }
    } catch (err) {
      console.error('[STEP 10 ERROR] Audio upload failed:', err);
      setAiState('error');
    }
  };


  const handleStartStop = () => {

    
    // Warm up/unlock the audio context within the user gesture!
    if (audioRef.current) {
      audioRef.current.play()
        .then(() => {
          audioRef.current?.pause();
        })
        .catch(err => {

        });
    }

    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusText = () => {
    switch (aiState) {
      case 'listening':
        return 'TARA is listening...';
      case 'thinking':
        return 'TARA is decoding context...';
      case 'speaking':
        return 'TARA is speaking...';
      case 'idle':
      default:
        return 'Voice Link Standby';
    }
  };

  // UI styling classes (unchanged)
  const stateClasses = {
    idle: 'border-cyan-500/20 text-cyan-400 orb-glow-idle',
    listening: 'border-green-500/40 text-green-400 orb-glow-listening',
    understanding: 'border-emerald-500/40 text-emerald-400 orb-glow-listening',
    thinking: 'border-orange-500/40 text-orange-400 orb-glow-thinking',
    generating: 'border-purple-500/40 text-purple-400 orb-glow-generating',
    speaking: 'border-blue-500/45 text-blue-400 orb-glow-speaking',
    completed: 'border-emerald-500/40 text-emerald-400 orb-glow-completed',
    error: 'border-red-500/45 text-red-500 orb-glow-error',
  };
  const currentClass = stateClasses[aiState] || stateClasses.idle;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-8 select-none text-text-primary overflow-hidden">
      {/* Telemetry Status Grid */}
      <div className="w-full max-w-lg flex justify-between items-center bg-bg-surface/30 border border-border-color p-4 rounded-2xl backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2 h-2 rounded-full ${
              isRecording
                ? aiState === 'listening'
                  ? 'bg-green-500 animate-ping'
                  : aiState === 'thinking'
                  ? 'bg-orange-500 animate-pulse'
                  : 'bg-blue-500 animate-pulse'
                : 'bg-text-muted'
            }`}
          />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {getStatusText()}
          </span>
        </div>
        {isRecording && (
          <span className="text-xs font-mono font-bold text-accent flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {formatTime(time)}
          </span>
        )}
      </div>

      {/* Main Core Mic with orbiting rings */}
      <div className="flex-1 flex flex-col items-center justify-center space-y-14 relative w-full max-w-xl">
        <div className="relative flex items-center justify-center w-80 h-80">
          {/* Pulsing Sonar expansion rings */}
          <AnimatePresence>
            {isRecording && (
              <>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0.6 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'easeOut' }}
                  className="absolute w-48 h-48 rounded-full border border-accent bg-accent/5 -z-10"
                />
                <motion.div
                  initial={{ scale: 0.8, opacity: 0.4 }}
                  animate={{ scale: 1.6, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ repeat: Infinity, duration: 2, delay: 0.8, ease: 'easeOut' }}
                  className="absolute w-48 h-48 rounded-full border border-accent bg-accent/5 -z-10"
                />
              </>
            )}
          </AnimatePresence>

          {/* Orbit HUD Rings */}
          <div className="absolute w-72 h-72 rounded-full border border-dashed border-accent/20 animate-spin-clockwise pointer-events-none" />
          <div className="absolute w-64 h-64 rounded-full border-2 border-dashed border-accent/15 animate-spin-counter pointer-events-none" />
          <div className="absolute w-56 h-56 rounded-full border border-accent/25 pointer-events-none" />

          {/* Central Mic button */}
          <button
            onClick={handleStartStop}
            data-testid="mic-button"
            className={`w-36 h-36 rounded-full border flex items-center justify-center bg-gradient-to-tr from-accent/15 via-white/5 to-accent/20 transition-all duration-500 cursor-pointer shadow-2xl relative z-50 pointer-events-auto ${currentClass}`}
          >
            {isRecording ? (
              <Square className="w-10 h-10 fill-current animate-pulse text-accent pointer-events-none" />
            ) : (
              <Mic className="w-12 h-12 text-text-secondary hover:text-accent pointer-events-none" />
            )}
          </button>
        </div>

        {/* Audio Waveform Levels */}
        <div className="h-12 flex items-end justify-center gap-1.5 w-[280px]">
          {isRecording ? (
            Array.from({ length: 18 }).map((_, i) => {
              const barDuration = 0.7 + ((i * 3) % 7) * 0.1;
              const isListening = aiState === 'listening';
              const isSpeaking = aiState === 'speaking';

              return (
                <div
                  key={i}
                  className={`w-1.5 bg-accent rounded-full transition-all duration-300 ${aiState === 'thinking' ? 'animate-pulse bg-orange-400' : ''}`}
                  style={{
                    height: isRecording && aiState !== 'thinking' ? '100%' : '15%',
                    transformOrigin: 'bottom',
                    animation:
                      isRecording && aiState !== 'thinking'
                        ? `wave-pulse ${barDuration}s ease-in-out infinite alternate`
                        : 'none',
                    animationDelay: `${i * 0.05}s`,
                    opacity: isRecording ? (isListening ? 0.75 : isSpeaking ? 1.0 : 0.4) : 0.2,
                  }}
                />
              );
            })
          ) : (
            <div className="text-[11px] text-text-muted italic flex items-center gap-2 font-bold tracking-wider uppercase">
              <Sparkles className="w-4 h-4 text-accent" />
              Tap core to engage vocal dialogue link
            </div>
          )}
        </div>
      </div>

      {/* Transcription Dialogue Panel */}
      {(lastTranscript || taraResponse) && (
        <div className="w-full max-w-lg bg-bg-surface/40 border border-border-color/60 p-5 rounded-2xl backdrop-blur-md space-y-3.5 my-4 shadow-xl">
          {lastTranscript && (
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-accent">You (Vocal Input)</span>
              <p className="text-sm text-text-primary leading-relaxed font-semibold italic">"{lastTranscript}"</p>
            </div>
          )}
          {taraResponse && (
            <div className="space-y-1 pt-2.5 border-t border-border-color/30">
              <span className="text-[10px] font-bold uppercase tracking-wider text-green-400">TARA</span>
              <p className="text-sm text-text-secondary leading-relaxed">{taraResponse}</p>
            </div>
          )}
        </div>
      )}

      {/* Control Buttons Tray */}
      <div className="w-full max-w-xs flex justify-around items-center bg-bg-surface/20 border border-border-color py-3 px-6 rounded-2xl backdrop-blur-md mb-2">
        <button
          onClick={() => setIsMuted(!isMuted)}
          title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
          className={`p-3 rounded-xl border transition-all cursor-pointer ${
            isMuted ? 'bg-red-500/10 border-red-500/30 text-red-500' : 'border-border-color text-text-secondary hover:text-text-primary hover:border-accent'
          }`}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          onClick={() => setSpeakerOn(!speakerOn)}
          title={speakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
          className={`p-3 rounded-xl border transition-all cursor-pointer ${
            !speakerOn ? 'bg-red-500/10 border-red-500/30 text-red-500' : 'border-border-color text-text-secondary hover:text-text-primary hover:border-accent'
          }`}
        >
          {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
      </div>

      <span className="text-[9px] text-text-muted text-center tracking-widest uppercase max-w-sm mb-1">
        Vocal Interface: Hinglish Synthesis Telemetry
      </span>
    </div>
  );
}

