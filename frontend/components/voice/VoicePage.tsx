'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, VolumeX, Square, Sparkles, Clock, Ear } from 'lucide-react';

// Backend API base URL
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Extended window interface for webkitSpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function VoicePage() {
  const { aiState, setAiState } = useTaraStore();
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [time, setTime] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [taraResponse, setTaraResponse] = useState<string>('');
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const sessionIdRef = useRef<string | null>(null);
  const speakerOnRef = useRef<boolean>(true);
  
  // VAD and AudioContext references
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  
  // Wake Word references
  const recognitionRef = useRef<any>(null);
  const isWakeWordListeningRef = useRef<boolean>(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isCancelledRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Initialize SpeechSynthesis and Audio element
  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.load();
    
    // Warmup audio
    if (typeof window !== 'undefined') {
      audioRef.current.volume = 1.0;
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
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
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // ---------- WAKE WORD DETECTION ----------
  const startWakeWordListener = () => {
    if (isWakeWordListeningRef.current) return;
    if (aiState !== 'idle' && aiState !== 'completed') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("SpeechRecognition API not supported in this browser. Wake word won't work.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      isWakeWordListeningRef.current = true;
      console.log("[WAKE WORD] Listening for 'Hey TARA'...");
    };

    recognition.onresult = (event: any) => {
      if (aiState !== 'idle' && aiState !== 'completed') return; // Ignore if already in conversation
      
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const combined = (finalTranscript + ' ' + interimTranscript).toLowerCase();
      if (combined.includes('hey tara')) {
        console.log("[WAKE WORD] Detected!");
        recognition.stop();
        startRecording(); // Enter conversation mode
      }
    };

    let lastError = '';

    recognition.onerror = (event: any) => {
      lastError = event.error;
      console.warn(`[WAKE WORD] Warning: ${event.error}. Wake word may be unavailable.`);
    };

    recognition.onend = () => {
      isWakeWordListeningRef.current = false;
      // Auto-restart wake word listener if we are still idle
      if (aiState === 'idle' || aiState === 'completed') {
        // If it was a network error, wait longer to prevent spamming
        const retryDelay = lastError === 'network' ? 5000 : 500;
        setTimeout(startWakeWordListener, retryDelay);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.error("[WAKE WORD] Failed to start:", e);
    }
  };

  // Start wake word listener when idle
  useEffect(() => {
    if ((aiState === 'idle' || aiState === 'completed') && !isRecording) {
      startWakeWordListener();
    } else {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    }
  }, [aiState, isRecording]);

  // ---------- VOICE SESSION HELPERS ----------
  const startVoiceSession = async (): Promise<string> => {
    const res = await fetch(`${API_BASE}/voice/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to start voice session');
    const data = await res.json();
    setSessionId(data.session_id);
    sessionIdRef.current = data.session_id;
    return data.session_id;
  };

  const stopVoiceSession = async (id: string) => {
    await fetch(`${API_BASE}/voice/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: id }),
    });
    setSessionId(null);
    sessionIdRef.current = null;
  };

  // ---------- SILENCE DETECTION (VAD) ----------
  const monitorSilence = () => {
    if (!analyserRef.current) return;
    
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    
    // Silence threshold
    if (average > 10) { 
      // User is speaking
      isSpeakingRef.current = true;
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    } else {
      // Silence detected
      if (!silenceTimerRef.current) {
        // Start 2 second timer if they spoke, 7 second initial cutoff if they never spoke
        const cutoffTime = isSpeakingRef.current ? 2000 : 7000;
        silenceTimerRef.current = setTimeout(() => {
          console.log(`[VAD] ${cutoffTime/1000} seconds of silence detected. Stopping recording.`);
          stopRecording();
        }, cutoffTime);
      }
    }
    
    if (isRecording) {
      requestAnimationFrame(monitorSilence);
    }
  };

  // ---------- RECORDING LOGIC ----------
  const startRecording = async () => {
    if (isRecording) return;
    
    try {
      const id = await startVoiceSession();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Setup AudioContext for VAD
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyserRef.current = analyser;
      isSpeakingRef.current = false; // Reset speaking state
      isCancelledRef.current = false; // Reset cancellation state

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

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        await uploadAudio(blob);
        
        // Cleanup VAD and tracks
        if (audioContextRef.current) audioContextRef.current.close();
        stream.getTracks().forEach((t) => t.stop());
        mediaRecorderRef.current = null;
        await stopVoiceSession(id);
      };

      recorder.onstart = () => {
        setAiState('listening');
        setIsRecording(true);
        setTime(0);
      };
      
      recorder.start(250);
      
      // Start VAD loop
      monitorSilence();
      
    } catch (err) {
      console.error('[PIPELINE ERROR] Error starting recording:', err);
    }
  };

  const stopRecording = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setAiState('thinking');
  };

  // ---------- TTS PLAYBACK ----------
  const speakText = (text: string, backendAudioUrl?: string) => {
    if (!speakerOnRef.current) {
      setAiState('completed');
      return;
    }
    
    setAiState('speaking');
    
    // Play Kokoro Backend Audio directly
    playBackendAudio(backendAudioUrl, text);
  };

  const playBackendAudio = async (url?: string, textToSpeak?: string) => {
    if (!url) {
       setAiState('completed');
       // Continuous conversation return
       setTimeout(startRecording, 500);
       return;
    }
    
    const fullAudioUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
    try {
      // Fetch as blob to inject X-TARA-TOKEN automatically via interceptor
      const res = await fetch(fullAudioUrl);
      if (!res.ok) throw new Error(`Audio fetch failed: ${res.status}`);
      
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      
      if (audioRef.current) {
        audioRef.current.src = objectUrl;
        await audioRef.current.play();
        audioRef.current.onended = () => {
          setAiState('completed');
          URL.revokeObjectURL(objectUrl);
          // Continuous conversation return
          setTimeout(startRecording, 500);
        };
      }
    } catch (err) {
      console.error('[AUDIO PLAY ERROR] Backend audio blocked by browser, falling back to local TTS.', err);
      // Fallback to browser TTS (Google Hindi voice if available)
      if (window.speechSynthesis && textToSpeak) {
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        const voices = window.speechSynthesis.getVoices();
        const hindiVoice = voices.find(v => v.lang.startsWith('hi') || v.name.includes('Google हिन्दी') || v.name.includes('Google Hindi'));
        if (hindiVoice) {
          utterance.voice = hindiVoice;
        } else {
           const fallbackVoice = voices.find(v => v.name.includes('Google'));
           if (fallbackVoice) utterance.voice = fallbackVoice;
        }
        utterance.onend = () => {
          setAiState('completed');
          setTimeout(startRecording, 500);
        };
        utterance.onerror = (e) => {
          console.error("[TTS FALLBACK ERROR]", e);
          setAiState('completed');
          setTimeout(startRecording, 500);
        };
        window.speechSynthesis.speak(utterance);
      } else {
        setAiState('completed');
        setTimeout(startRecording, 500);
      }
    }
  };

  // ---------- AUDIO UPLOAD & LLM ----------
  const uploadAudio = async (blob: Blob) => {
    if (isCancelledRef.current) {
      console.log("[PIPELINE] Upload aborted due to manual cancellation.");
      return;
    }
    const activeSessionId = sessionIdRef.current || 'default';
    const form = new FormData();
    form.append('session_id', activeSessionId);
    form.append('file', blob, 'audio.webm');

    abortControllerRef.current = new AbortController();
    const timeoutId = setTimeout(() => abortControllerRef.current?.abort(), 120000); // 120s timeout for local LLMs

    try {
      const liveRes = await fetch(`${API_BASE}/voice/live`, {
        method: 'POST',
        body: form,
        signal: abortControllerRef.current.signal,
      });
      clearTimeout(timeoutId);
      
      if (isCancelledRef.current) return;

      if (!liveRes.ok) throw new Error(`Live voice request failed with status ${liveRes.status}`);
      const data = await liveRes.json();
      
      if (activeSessionId !== sessionIdRef.current) {
         console.log("[PIPELINE] Discarding response from an old session.");
         return;
      }
      
      if (data.transcription) {
        setLastTranscript(data.transcription);
      }
      if (data.response) {
        setTaraResponse(data.response);
      }
      
      // Only speak if transcription was not empty (prevents loops on silence)
      if (data.transcription && data.transcription.trim().length > 0) {
          speakText(data.response || "No response", data.audio_url);
      } else {
          // If empty transcription, just go back to listening
          setAiState('completed');
          setTimeout(startRecording, 500);
      }
      
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        console.log('[PIPELINE] Request was aborted or timed out.');
        if (!isCancelledRef.current) {
           setAiState('error');
           setTimeout(() => setAiState('idle'), 2000);
        }
        return;
      }
      console.error('[STEP 10 ERROR] Audio upload failed:', err);
      if (!isCancelledRef.current) {
        setAiState('error');
        setTimeout(() => setAiState('idle'), 2000);
      }
    }
  };

  const handleStartStop = () => {
    if (audioRef.current) {
      audioRef.current.play().then(() => audioRef.current?.pause()).catch(() => {});
    }

    if (isRecording) {
      isCancelledRef.current = true;
      if (abortControllerRef.current) abortControllerRef.current.abort();
      stopRecording();
      setAiState('idle'); // Manual stop goes back to idle (wake word mode)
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
        return 'Wake Word Standby (Say "Hey TARA")';
    }
  };

  const stateClasses: Record<string, string> = {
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
                : (aiState === 'idle' || aiState === 'completed') ? 'bg-cyan-400 animate-pulse' : 'bg-text-muted'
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

          <div className="absolute w-72 h-72 rounded-full border border-dashed border-accent/20 animate-spin-clockwise pointer-events-none" />
          <div className="absolute w-64 h-64 rounded-full border-2 border-dashed border-accent/15 animate-spin-counter pointer-events-none" />
          <div className="absolute w-56 h-56 rounded-full border border-accent/25 pointer-events-none" />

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
              <Ear className="w-4 h-4 text-accent animate-pulse" />
              Say "Hey TARA" or tap to engage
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
        Vocal Interface: Hinglish Synthesis Telemetry (Continuous Mode)
      </span>
    </div>
  );
}
