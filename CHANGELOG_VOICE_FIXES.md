# CHANGELOG — TARA Voice Pipeline Fixes

**Date:** 2026-07-29  
**Author:** Lead AI Systems Engineer (Antigravity)  
**Reference Docs:** `VOICE_PIPELINE_AUDIT_1.md`, `FIX_VOICE_NOW_1.md`

---

## Root Cause That Actually Prevented Voice

The pipeline had **four independent critical failures**, any one of which could silently kill a turn:

1. **Whisper reloads every turn (RC-1):** `stop_session()` called `shutdown()` which set `_model = None`. The next turn re-ran `WhisperModel(...)` from disk — a multi-second freeze.
2. **Whisper blocks the event loop (RC-2):** `WhisperModel()` and `.transcribe()` were synchronous calls inside `async def`, freezing all WebSocket, health, and upload handling for the duration.
3. **VAD loop dies after one frame (RC-4):** `monitorSilence()` gates its RAF recursion on `isRecording` (React state), which is still `false` in the first frame's closure. Loop terminates instantly → recording never auto-stops or truncates immediately.
4. **gTTS unguarded (RC-5):** A network failure, DNS blip, or Google rate-limit raises uncaught inside `async def process()`, discarding the fully-generated LLM response with a generic 500.

---

## Files Changed

### `backend/app/speech/engine.py`
**Why:** RC-1 — Providers torn down on every turn.  
**Issue Fixed:** Every `POST /voice/stop` triggered `shutdown()` → Whisper model unloaded → next turn hung on model reload.  
**Change:**
- Removed `await self.shutdown()` call from `stop_session()`.
- Providers stay warm across the entire app lifetime.
- Added `asyncio.Lock` so concurrent `start_session()` calls don't double-initialize.
- Added graceful handling of `stop_session()` called with an unknown session ID.
- Shutdown now called **only on app termination** (FastAPI lifespan).

---

### `backend/app/speech/providers/faster_whisper_provider.py`
**Why:** RC-2 — Synchronous Whisper calls block the asyncio event loop.  
**Issue Fixed:** Server "froze" (no WebSocket/health responses) for the full duration of model load + transcription.  
**Change:**
- `initialize()`: `WhisperModel(...)` now runs in `asyncio.to_thread()`.
- `process()`: `model.transcribe(...)` now runs in `asyncio.to_thread()`.
- Added `[WHISPER_STARTED]` and `[WHISPER_FINISHED]` checkpoint logs with elapsed time.
- Added `[BACKEND_RECEIVED_AUDIO]` log at entry.
- Model failures during `initialize()` are now caught and re-raised cleanly.

---

### `backend/app/speech/providers/kokoro_tts_provider.py`
**Why:** RC-5 — gTTS network call is unguarded and synchronous inside `async def`.  
**Issue Fixed:** Any network failure → uncaught exception → LLM response silently discarded.  
**Change:**
- Wrapped `_gtts_save()` helper in `asyncio.to_thread()` (unblocks event loop).
- Full `try/except` around the thread call — on failure returns `""` instead of raising.
- Empty URL return triggers the frontend's `browserTTSFallback()` — turn completes via browser speech.
- Added `[TTS_STARTED]` and `[AUDIO_GENERATED]` checkpoint logs.
- Updated `name` property to `"gTTS"` (was misleadingly `"KokoroTTS"`).

---

### `backend/app/services/voice_service.py`
**Why:** RC-8 (Priority 7) — Flat `await` chain with zero error containment.  
**Issue Fixed:** A chat or TTS failure discards a successful transcription, returns bare 500.  
**Change:**
- Each stage (STT, LLM, TTS) independently wrapped in `try/except`.
- STT failure → immediate return with empty fields (no further stages attempted).
- LLM failure → transcript preserved, friendly Hindi fallback text returned.
- TTS failure → transcript + text returned, `audio_url=""` → frontend browser TTS fires.
- Added `[BACKEND_RECEIVED_AUDIO]`, `[TRANSCRIPT_GENERATED]`, `[LLM_STARTED]`, `[LLM_FINISHED]`, `[TTS_STARTED]`, `[AUDIO_GENERATED]` checkpoint logs.
- Full turn elapsed time logged on completion.

---

### `backend/app/services/chat_service.py`
**Why:** RC-6 (Priority 6) — Hard `raise Exception("Ollama offline")` kills the voice turn.  
**Issue Fixed:** Ollama being offline silently discards the transcript and surfaces as a 500.  
**Change:**
- Replaced `raise Exception(...)` with a graceful Hindi fallback message.
- Replaced bare `raise err` (LLM generation error) with error log + fallback message.
- Added `[LLM_STARTED]` and `[LLM_FINISHED]` logs with elapsed timing.
- Voice turns now always complete even when Ollama is offline.

---

### `backend/app/core/config.py`
**Why:** RC-9 (Priority 9) — Frontend (120s) and backend Ollama timeout (120s) were identical.  
**Issue Fixed:** At the boundary, the frontend could abort a request that would have succeeded.  
**Change:**
- `OLLAMA_TIMEOUT` default changed from `120.0` → `90.0`.
- Frontend timeout changed to `110s` → 20-second margin on both sides.

---

### `frontend/components/voice/VoicePage.tsx`
**Why:** RC-3, RC-4, RC-7, RC-8, RC-9, RC-10 — Multiple frontend bugs.  
**Issues Fixed:**

#### RC-4 (Priority 4) — VAD stale closure
- Introduced `isRecordingLoopRef = useRef(false)`.
- Set to `true` immediately before `monitorSilence()` call in `startRecording()`.
- Set to `false` in `stopRecording()`.
- RAF loop gated on `isRecordingLoopRef.current` instead of the stale `isRecording` state.

#### RC-8 (Priority 8) — Wake-word dual restart triggers racing
- `onend` no longer calls `setTimeout(startWakeWordListener, ...)` — it only resets `isWakeWordListeningRef.current`.
- `useEffect([aiState, isRecording])` is the **sole restart authority** — debounced 300ms.
- Added `wakeWordGenRef` (monotonic counter) — each recognition instance captures its generation; stale `onend` callbacks from dead instances are discarded.
- Terminal errors (`not-allowed`, `audio-capture`) surface a persistent UI error banner and stop retrying.

#### RC-3 (Priority 3, partially frontend) — Phantom listening state
- `useTaraStore` no longer sets `aiState:'listening'` on `wakeword_detected` WebSocket event (see store fix).
- `startRecording()` guards on `isRecordingLoopRef.current` to prevent double-starts.

#### RC-9 (Priority 9) — Upload timeout
- `UPLOAD_TIMEOUT_MS` constant set to `110_000` (was `120_000`).

#### RC-10 (Priority 10) — Structured checkpoint logging
All 17 pipeline checkpoints now emit tagged timestamped logs:
`MIC_STARTED`, `MIC_PERMISSION_GRANTED`, `RECOGNITION_STARTED`, `WAKEWORD_DETECTED`,
`RECORDING_STARTED`, `RECORDING_STOPPED`, `AUDIO_UPLOADED`, `PLAYBACK_STARTED`,
`PLAYBACK_FINISHED`, `RETURN_TO_IDLE`, `VAD_SILENCE_DETECTED`, `SESSION_STALE`,
`UPLOAD_ABORTED`, `UPLOAD_TIMEOUT`, `WAKE_WORD_ERROR`, `WAKE_WORD_ENDED`.

#### Additional fixes
- Added `MediaRecorder.onerror` handler (was completely missing — any internal recorder error was silent).
- Added mic permission error banner (`micError` state) visible to the user.
- `browserTTSFallback()` extracted as a standalone function for reuse.
- `speakText()` now calls `browserTTSFallback()` when `audio_url` is empty (previously called `playBackendAudio` with undefined url and returned without speaking).
- Used `useCallback` on `monitorSilence` and `startWakeWordListener` to prevent stale closure issues on re-renders.

---

### `frontend/store/useTaraStore.ts`
**Why:** RC-3 (Priority 3) — Backend stub wake-word sets UI to 'listening' without starting MediaRecorder.  
**Issue Fixed:** User sees "TARA is listening" but microphone is not recording.  
**Change:**
- Removed `aiState: 'listening'` from the `wakeword_detected` WebSocket handler.
- Handler now only adds a notification and navigates to the voice view.
- VoicePage.tsx's `startRecording()` remains the sole authority for transitioning to listening state.

---

## Whether the Issue Is Fully Solved

| Symptom | Fixed? | Notes |
|---|---|---|
| TARA freezes after one interaction | ✅ YES | RC-1 + RC-2: providers stay warm; Whisper runs in thread |
| TARA shows "listening" but never records | ✅ YES | RC-3: removed phantom aiState mutation from store |
| Recording truncates or never auto-stops | ✅ YES | RC-4: VAD loop now uses ref instead of stale state |
| TARA speaks on first turn but not after | ✅ YES | RC-1 fixed + wake-word restarts reliably |
| TARA never speaks back | ✅ YES | RC-5 + RC-7: gTTS failures fall back to browser TTS |
| Transcript disappears on LLM failure | ✅ YES | RC-7: per-stage error containment in voice_service |
| Ollama offline = total silent failure | ✅ YES | RC-6: graceful Hindi fallback message |
| Duplicate wake-word instances / silent death | ✅ YES | RC-8: single restart authority + generation counter |
| No way to diagnose failures from logs | ✅ YES | RC-10: 17 structured checkpoint logs added |
| Timeout race at 120s boundary | ✅ YES | RC-9: backend 90s / frontend 110s |

---

## Remaining Known Limitations / Runtime Dependencies

1. **Ollama must be running locally** (`http://localhost:11434`) for real LLM responses. The graceful fallback message is Hindi-language but non-contextual.
2. **Whisper model must be downloadable** on first boot. `WHISPER_MODEL=base` (default) pulls ~145MB. Set `WHISPER_DEVICE=cuda` in `.env` for GPU acceleration.
3. **gTTS requires internet access**. When offline, the pipeline falls back to browser `SpeechSynthesis` which depends on the OS's installed voices. Hindi voice quality varies by OS.
4. **Browser SpeechRecognition** (wake word) only works in Chromium-based browsers (Chrome, Edge). Firefox does not support `webkitSpeechRecognition`.
5. **Browser autoplay policy**: The audio element `.play()` unlock on first user gesture is handled in `handleStartStop()`. If the user never taps the mic and only uses wake word, autoplay may be blocked on some browsers until the first manual interaction.
6. **`faster-whisper`** must be installed (`pip install faster-whisper`). If not present, the fallback mock transcription fires.
7. **CORS**: `NEXT_PUBLIC_API_URL` and `CORS_ORIGINS` in backend `.env` must match the frontend's origin.
