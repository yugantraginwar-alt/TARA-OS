import uuid
import asyncio
from enum import Enum
from typing import Dict, Any, Optional

from loguru import logger

from app.core.websocket_manager import manager
from app.speech.providers.faster_whisper_provider import FasterWhisperSTTProvider
from app.speech.providers.kokoro_tts_provider import KokoroTTSProvider


class VoiceState(str, Enum):
    IDLE = "idle"
    LISTENING = "listening"
    RECORDING = "recording"
    TRANSCRIBING = "transcribing"
    THINKING = "thinking"
    GENERATING = "generating"
    SPEAKING = "speaking"
    COMPLETED = "completed"
    ERROR = "error"


class VoiceEngine:
    """Core orchestrator for voice sessions.
    Manages providers, session lifecycle, and broadcasts state via WebSocket.

    FIX RC-1: Providers are NO LONGER torn down when sessions become empty.
    They stay warm across turns.  Shutdown only happens on app termination.
    """

    def __init__(self) -> None:
        self._sessions: Dict[str, Dict[str, Any]] = {}
        self._stt_provider = FasterWhisperSTTProvider()
        self._tts_provider = KokoroTTSProvider()
        self._initialized = False
        # Lock so concurrent start_session calls don't double-initialize
        self._init_lock = asyncio.Lock()

    async def _initialize_providers(self) -> None:
        """Initialize providers exactly once.  Idempotent and concurrency-safe."""
        async with self._init_lock:
            if not self._initialized:
                logger.info("[PIPELINE] Initializing VoiceEngine providers (first run only).")
                await self._stt_provider.initialize()
                await self._tts_provider.initialize()
                self._initialized = True
                logger.info("[PIPELINE] VoiceEngine providers initialized and warm.")

    async def start_session(self) -> str:
        await self._initialize_providers()
        session_id = uuid.uuid4().hex
        self._sessions[session_id] = {
            "state": VoiceState.IDLE,
            "last_error": None,
        }
        await self._broadcast_state(session_id, VoiceState.IDLE)
        logger.info(f"[PIPELINE] Voice session started: {session_id}")
        return session_id

    async def stop_session(self, session_id: str) -> None:
        if session_id not in self._sessions:
            # Session may have already been cleaned — log and return gracefully
            logger.warning(f"[PIPELINE] stop_session called for unknown session: {session_id}")
            return
        # Broadcast completed state before removing session
        await self._broadcast_state(session_id, VoiceState.COMPLETED)
        del self._sessions[session_id]
        logger.info(f"[PIPELINE] Voice session stopped: {session_id}")
        # FIX RC-1: Do NOT call self.shutdown() here.
        # Providers remain warm so the next turn starts immediately without reloading Whisper.

    async def shutdown(self) -> None:
        """Called only on app termination — not on every turn end."""
        logger.info("[PIPELINE] VoiceEngine shutdown initiated (app termination).")
        await self._stt_provider.shutdown()
        await self._tts_provider.shutdown()
        self._initialized = False
        logger.info("[PIPELINE] VoiceEngine providers shut down cleanly.")

    async def transcribe(self, session_id: str, audio_file) -> str:
        self._ensure_session(session_id)
        await self._set_state(session_id, VoiceState.TRANSCRIBING)
        transcription = await self._stt_provider.process(audio_file)
        await self._set_state(session_id, VoiceState.COMPLETED)
        return transcription

    async def synthesize(self, session_id: str, text: str) -> str:
        self._ensure_session(session_id)
        await self._set_state(session_id, VoiceState.GENERATING)
        audio_url = await self._tts_provider.process(text)
        await self._set_state(session_id, VoiceState.COMPLETED)
        return audio_url

    async def get_status(self, session_id: str) -> Dict[str, Any]:
        if session_id not in self._sessions:
            return {"state": "inactive", "error": "session_not_found"}
        sess = self._sessions[session_id]
        return {"state": sess["state"].value, "error": sess["last_error"]}

    async def list_providers(self) -> Dict[str, str]:
        return {
            "stt": self._stt_provider.name,
            "tts": self._tts_provider.name,
        }

    def _ensure_session(self, session_id: str) -> None:
        if session_id not in self._sessions:
            # Auto-create a session if it was somehow missing (belt-and-suspenders)
            self._sessions[session_id] = {
                "state": VoiceState.IDLE,
                "last_error": None,
            }

    async def _set_state(self, session_id: str, state: VoiceState, extra: Optional[Dict[str, Any]] = None) -> None:
        if session_id not in self._sessions:
            return
        self._sessions[session_id]["state"] = state
        payload = {
            "event": "voice_state",
            "session_id": session_id,
            "state": state.value,
        }
        if extra:
            payload.update(extra)
        try:
            await manager.broadcast(payload)
        except Exception as e:
            logger.warning(f"[PIPELINE] WebSocket broadcast failed (non-fatal): {e}")
        logger.debug(f"[PIPELINE] Voice session {session_id} → {state.value}")

    async def _broadcast_state(self, session_id: str, state: VoiceState) -> None:
        await self._set_state(session_id, state)


# Singleton instance used by FastAPI routes
voice_engine = VoiceEngine()
