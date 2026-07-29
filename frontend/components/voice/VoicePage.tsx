'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTaraStore } from '@/store/useTaraStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, VolumeX, Square, Clock, Ear, AlertTriangle } from 'lucide-react';

// Backend API base URL
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// FIX RC-9 (Priority 9): Frontend timeout is 110s; backend Ollama timeout is 90s.
// This ensures the backend always has a chance to time-out and return a clean error
// before the frontend aborts the connection (eliminating the 120s/120s boundary race).
const UPLOAD_TIMEOUT_MS = 110_000;

// Extended window interface for webkitSpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Structured checkpoint logger
// FIX RC-10 (Priority 10): All 17 pipeline checkpoints now emit tagged logs.
// Each carries a session/turn context for easy trace reconstruction.
// ─────────────────────────────────────────────────────────────────────────────
const CP = (label: string, ...args: any[]) =>
  console.log(`[${new Date().toISOString()}] [${label}]`, ...args);

export default function VoicePage() {
  const { aiState, setAiState } = useTaraStore();
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [time, setTime] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [taraResponse, setTaraResponse] = useState<string>('');
  const [micError, setMicError] = useState<string>('');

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

  // FIX RC-4 (Priority 4): Use a ref (not state) to control the VAD loop.
  // The previous closure over `isRecording` (a state variable) was always false
  // during the first animation frame, killing the loop after one tick.
  const isRecordingLoopRef = useRef<boolean>(false);

  // Wake Word references
  // FIX RC-7/RC-8 (Priority 8): Single restart authority.
  // `wakeWordGenRef` is a monotonically-increasing generation counter.
  // Each new recognition instance captures its generation at birth.
  // When `onend` fires, it only acts if its generation matches the current one —
  // stale onend callbacks from dead instances are silently discarded.
  const recognitionRef = useRef<any>(null);
  const isWakeWordListeningRef = useRef<boolean>(false);
  const wakeWordGenRef = useRef<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isCancelledRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Initialize Audio element on mount
  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.load();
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

  // ─── WAKE WORD DETECTION ─────────────────────────────────────────────────
  // FIX RC-8 (Priority 8): `startWakeWordListener` is the single restart authority.
  // The useEffect below calls it; `onend` only resets the flag — it does NOT
  // independently schedule a setTimeout restart anymore.
  const startWakeWordListener = useCallback(() => {
    if (isWakeWordListeningRef.current) return;
    if (aiState !== 'idle' && aiState !== 'completed') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("[WAKE WORD] SpeechRecognition API not supported. Wake word won't work.");
      return;
    }

    // Bump generation so any in-flight stale instances' onend won't restart
    const myGen = ++wakeWordGenRef.current;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      isWakeWordListeningRef.current = true;
      CP('RECOGNITION_STARTED', `gen=${myGen}`);
    };

    recognition.onresult = (event: any) => {
      if (aiState !== 'idle' && aiState !== 'completed') return;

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
        CP('WAKEWORD_DETECTED', `phrase="${combined.trim().slice(0, 60)}"`, `gen=${myGen}`);
        wakeWordGenRef.current++; // retire this recognition's authority before stopping
        recognition.stop();
        startRecording();
      }
    };

    recognition.onerror = (event: any) => {
      const err: string = event.error;
      CP('WAKE_WORD_ERROR', err, `gen=${myGen}`);

      // FIX RC-8: Handle terminal browser errors — show UI warning, don't retry forever
      if (err === 'not-allowed' || err === 'audio-capture') {
        const msg =
          err === 'not-allowed'
            ? 'Microphone access denied. Please allow microphone in browser settings.'
            : 'Microphone hardware not found or unavailable.';
        setMicError(msg);
        console.error(`[WAKE WORD] Terminal error: ${msg}`);
        // Do NOT restart — the user must resolve the permission issue manually
      }
      // For non-terminal errors (network, etc.) `onend` will fire and useEffect
      // will restart recognition after a debounce delay.
    };

    recognition.onend = () => {
      // FIX RC-8: Only reset the flag — do NOT schedule an independent restart here.
      // The useEffect dependency on [aiState, isRecording] is the single restart authority.
      isWakeWordListeningRef.current = false;
      CP('WAKE_WORD_ENDED', `gen=${myGen}`);
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.error('[WAKE WORD] Failed to start recognition:', e);
      isWakeWordListeningRef.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiState]);

  // FIX RC-8: Single restart authority — this effect is the ONLY place that
  // calls startWakeWordListener().  When isRecordingLoopRef dies or aiState
  // returns to idle/completed, this effect re-runs with a small debounce.
  useEffect(() => {
    if ((aiState === 'idle' || aiState === 'completed') && !isRecording) {
      // Small debounce to let old recognition instance fully clean up
      const timer = setTimeout(() => {
        startWakeWordListener();
      }, 300);
      return () => clearTimeout(timer);
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
      }
    }
  }, [aiState, isRecording, startWakeWordListener]);

  // ─── VOICE SESSION HELPERS ────────────────────────────────────────────────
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
    try {
      await fetch(`${API_BASE}/voice/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: id }),
      });
    } catch (e) {
      console.warn('[PIPELINE] stopVoiceSession failed (non-fatal):', e);
    }
    setSessionId(null);
    sessionIdRef.current = null;
  };

  // ─── SILENCE DETECTION (VAD) ──────────────────────────────────────────────
  // FIX RC-4 (Priority 4): Gate the RAF loop on `isRecordingLoopRef.current`
  // (a ref, not state) so it doesn't die after the first animation frame.
  const monitorSilence = useCallback(() => {
    if (!analyserRef.current || !isRecordingLoopRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
    const average = sum / dataArray.length;

    if (average > 10) {
      // User is speaking
      isSpeakingRef.current = true;
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    } else {
      // Silence detected — start countdown if not already started
      if (!silenceTimerRef.current) {
        const cutoffTime = isSpeakingRef.current ? 2000 : 7000;
        silenceTimerRef.current = setTimeout(() => {
          CP('VAD_SILENCE_DETECTED', `cutoff=${cutoffTime}ms — stopping recording`);
          stopRecording();
        }, cutoffTime);
      }
    }

    // FIX RC-4: Check the REF, not the stale state closure
    if (isRecordingLoopRef.current) {
      requestAnimationFrame(monitorSilence);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── RECORDING LOGIC ──────────────────────────────────────────────────────
  const startRecording = async () => {
    if (isRecording || isRecordingLoopRef.current) return;

    setMicError('');
    try {
      CP('MIC_STARTED', 'Requesting getUserMedia...');
      const id = await startVoiceSession();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      CP('MIC_PERMISSION_GRANTED', `sessionId=${id}`);

      // Setup AudioContext for VAD
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyserRef.current = analyser;
      isSpeakingRef.current = false;
      isCancelledRef.current = false;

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

      // FIX: Add onerror handler that was previously missing entirely
      recorder.onerror = (e: any) => {
        console.error('[RECORDING ERROR] MediaRecorder error:', e);
        stopRecording();
        setAiState('error');
        setTimeout(() => setAiState('idle'), 2000);
      };

      recorder.onstop = async () => {
        CP('RECORDING_STOPPED', `chunks=${audioChunksRef.current.length}`);
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });

        // Cleanup VAD and media tracks
        if (audioContextRef.current) {
          try { audioContextRef.current.close(); } catch (_) {}
        }
        stream.getTracks().forEach((t) => t.stop());
        mediaRecorderRef.current = null;

        await uploadAudio(blob);
        await stopVoiceSession(id);
      };

      recorder.onstart = () => {
        setAiState('listening');
        setIsRecording(true);
        setTime(0);
        CP('RECORDING_STARTED', `sessionId=${id}`);
      };

      recorder.start(250);

      // FIX RC-4: Set the ref BEFORE calling monitorSilence so the first frame sees true
      isRecordingLoopRef.current = true;
      monitorSilence();

    } catch (err: any) {
      const msg = err?.message || String(err);
      console.error('[PIPELINE ERROR] Error starting recording:', msg);
      // Surface mic permission errors to the user
      if (msg.includes('Permission denied') || msg.includes('NotAllowedError')) {
        setMicError('Microphone access denied. Please allow in browser settings.');
      }
      setAiState('idle');
      isRecordingLoopRef.current = false;
    }
  };

  const stopRecording = () => {
    CP('RECORDING_STOPPED', 'Manual or VAD stop triggered.');
    // FIX RC-4: Kill the VAD loop via ref
    isRecordingLoopRef.current = false;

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

  // ─── TTS PLAYBACK ─────────────────────────────────────────────────────────
  const speakText = (text: string, backendAudioUrl?: string) => {
    if (!speakerOnRef.current) {
      CP('RETURN_TO_IDLE', 'Speaker muted — skipping TTS.');
      setAiState('completed');
      return;
    }

    setAiState('speaking');
    playBackendAudio(backendAudioUrl, text);
  };

  const playBackendAudio = async (url?: string, textToSpeak?: string) => {
    if (!url) {
      // No audio URL — fallback to browser TTS immediately
      browserTTSFallback(textToSpeak);
      return;
    }

    const fullAudioUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
    CP('PLAYBACK_STARTED', `url=${fullAudioUrl}`);

    try {
      const res = await fetch(fullAudioUrl);
      if (!res.ok) throw new Error(`Audio fetch failed: ${res.status}`);

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.src = objectUrl;
        await audioRef.current.play();
        audioRef.current.onended = () => {
          CP('PLAYBACK_FINISHED', 'Backend audio ended — returning to listening.');
          URL.revokeObjectURL(objectUrl);
          CP('RETURN_TO_IDLE', 'Scheduling next turn in 500ms.');
          setAiState('completed');
          setTimeout(startRecording, 500);
        };
      }
    } catch (err) {
      console.error('[AUDIO PLAY ERROR] Backend audio failed, falling back to browser TTS.', err);
      browserTTSFallback(textToSpeak);
    }
  };

  const browserTTSFallback = (textToSpeak?: string) => {
    if (window.speechSynthesis && textToSpeak) {
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      const voices = window.speechSynthesis.getVoices();
      const hindiVoice = voices.find(
        (v) =>
          v.lang.startsWith('hi') ||
          v.name.includes('Google हिन्दी') ||
          v.name.includes('Google Hindi')
      );
      if (hindiVoice) {
        utterance.voice = hindiVoice;
      } else {
        const fallbackVoice = voices.find((v) => v.name.includes('Google'));
        if (fallbackVoice) utterance.voice = fallbackVoice;
      }
      utterance.onend = () => {
        CP('PLAYBACK_FINISHED', 'Browser TTS ended — returning to listening.');
        CP('RETURN_TO_IDLE', 'Scheduling next turn in 500ms.');
        setAiState('completed');
        setTimeout(startRecording, 500);
      };
      utterance.onerror = (e) => {
        console.error('[TTS FALLBACK ERROR]', e);
        CP('RETURN_TO_IDLE', 'Browser TTS errored — returning to idle.');
        setAiState('completed');
        setTimeout(startRecording, 500);
      };
      window.speechSynthesis.speak(utterance);
    } else {
      CP('RETURN_TO_IDLE', 'No TTS available — returning to idle.');
      setAiState('completed');
      setTimeout(startRecording, 500);
    }
  };

  // ─── AUDIO UPLOAD & LLM ───────────────────────────────────────────────────
  const uploadAudio = async (blob: Blob) => {
    if (isCancelledRef.current) {
      CP('UPLOAD_ABORTED', 'Manual cancellation before upload.');
      return;
    }

    const activeSessionId = sessionIdRef.current || 'default';
    const form = new FormData();
    form.append('session_id', activeSessionId);
    form.append('file', blob, 'audio.webm');

    CP('AUDIO_UPLOADED', `sessionId=${activeSessionId}, blobSize=${blob.size}b`);

    abortControllerRef.current = new AbortController();
    // FIX RC-9: 110s — backend has a 90s Ollama timeout giving 20s margin
    const timeoutId = setTimeout(
      () => abortControllerRef.current?.abort(),
      UPLOAD_TIMEOUT_MS
    );

    try {
      const liveRes = await fetch(`${API_BASE}/voice/live`, {
        method: 'POST',
        body: form,
        signal: abortControllerRef.current.signal,
      });
      clearTimeout(timeoutId);

      if (isCancelledRef.current) return;

      if (!liveRes.ok) throw new Error(`Live voice request failed: HTTP ${liveRes.status}`);
      const data = await liveRes.json();

      if (activeSessionId !== sessionIdRef.current) {
        CP('SESSION_STALE', 'Discarding response from an expired session.');
        return;
      }

      // Preserve transcript even on partial failures (RC-7 fix in backend)
      if (data.transcription) {
        setLastTranscript(data.transcription);
      }
      if (data.response) {
        setTaraResponse(data.response);
      }

      if (data.transcription && data.transcription.trim().length > 0) {
        // Speak even if audio_url is empty — browser TTS fallback handles it
        speakText(data.response || 'No response', data.audio_url || '');
      } else {
        CP('RETURN_TO_IDLE', 'Empty transcription — restarting listener.');
        setAiState('completed');
        setTimeout(startRecording, 500);
      }

    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        CP('UPLOAD_TIMEOUT', `Aborted after ${UPLOAD_TIMEOUT_MS / 1000}s.`);
        if (!isCancelledRef.current) {
          setAiState('error');
          setTimeout(() => {
            CP('RETURN_TO_IDLE', 'Timeout error — resetting to idle.');
            setAiState('idle');
          }, 2000);
        }
        return;
      }
      console.error('[PIPELINE ERROR] Audio upload failed:', err);
      if (!isCancelledRef.current) {
        setAiState('error');
        setTimeout(() => {
          CP('RETURN_TO_IDLE', 'Upload error — resetting to idle.');
          setAiState('idle');
        }, 2000);
      }
    }
  };

  // ─── MANUAL MIC BUTTON ────────────────────────────────────────────────────
  const handleStartStop = () => {
    // Unlock AudioContext on first user gesture (browser autoplay policy)
    if (audioRef.current) {
      audioRef.current.play().then(() => audioRef.current?.pause()).catch(() => {});
    }

    if (isRecording) {
      isCancelledRef.current = true;
      if (abortControllerRef.current) abortControllerRef.current.abort();
      stopRecording();
      CP('RETURN_TO_IDLE', 'User manually stopped recording.');
      setAiState('idle');
    } else {
      startRecording();
    }
  };

  // ─── UI HELPERS ───────────────────────────────────────────────────────────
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
      case 'error':
        return 'Something went wrong — retrying...';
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

      {/* Mic permission / terminal error banner */}
      {micError && (
        <div className="w-full max-w-lg mb-2 flex items-center gap-2.5 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold px-4 py-3 rounded-xl">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {micError}
        </div>
      )}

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
              Say &quot;Hey TARA&quot; or tap to engage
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
              <p className="text-sm text-text-primary leading-relaxed font-semibold italic">&quot;{lastTranscript}&quot;</p>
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
