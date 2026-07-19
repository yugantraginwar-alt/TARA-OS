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
    """

    def __init__(self) -> None:
        self._sessions: Dict[str, Dict[str, Any]] = {}
        self._stt_provider = FasterWhisperSTTProvider()
        self._tts_provider = KokoroTTSProvider()
        self._initialized = False

    async def _initialize_providers(self) -> None:
        if not self._initialized:
            await self._stt_provider.initialize()
            await self._tts_provider.initialize()
            self._initialized = True
            logger.info("VoiceEngine providers initialized.")

    async def start_session(self) -> str:
        await self._initialize_providers()
        session_id = uuid.uuid4().hex
        self._sessions[session_id] = {
            "state": VoiceState.IDLE,
            "last_error": None,
        }
        await self._broadcast_state(session_id, VoiceState.IDLE)
        logger.info(f"Voice session started: {session_id}")
        return session_id

    async def stop_session(self, session_id: str) -> None:
        if session_id not in self._sessions:
            raise ValueError("Invalid session id")
        # Broadcast completed state before removing session to avoid KeyError
        await self._broadcast_state(session_id, VoiceState.COMPLETED)
        # Remove session after broadcasting
        del self._sessions[session_id]
        logger.info(f"Voice session stopped: {session_id}")
        if not self._sessions:
            await self.shutdown()

    async def shutdown(self) -> None:
        await self._stt_provider.shutdown()
        await self._tts_provider.shutdown()
        self._initialized = False
        logger.info("VoiceEngine providers shut down.")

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
            self._sessions[session_id] = {
                "state": VoiceState.IDLE,
                "last_error": None,
            }


    async def _set_state(self, session_id: str, state: VoiceState, extra: Optional[Dict[str, Any]] = None) -> None:
        self._sessions[session_id]["state"] = state
        payload = {
            "event": "voice_state",
            "session_id": session_id,
            "state": state.value,
        }
        if extra:
            payload.update(extra)
        await manager.broadcast(payload)
        logger.debug(f"Voice session {session_id} state updated to {state.value}")

    async def _broadcast_state(self, session_id: str, state: VoiceState) -> None:
        await self._set_state(session_id, state)

# Singleton instance used by FastAPI routes
voice_engine = VoiceEngine()
