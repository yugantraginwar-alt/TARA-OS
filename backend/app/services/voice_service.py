from fastapi import UploadFile
from loguru import logger
from typing import Optional

from app.schemas.voice import (
    TranscribeResponse,
    SpeechResponse,
    StartResponse,
    StopResponse,
    StatusResponse,
    ProvidersResponse,
)
from app.speech.engine import voice_engine


class VoiceService:
    """Facade service that forwards requests to the VoiceEngine core.
    Maintains backward‑compatible signatures for the FastAPI routes.
    """

    async def start(self) -> StartResponse:
        session_id = await voice_engine.start_session()
        return StartResponse(session_id=session_id)

    async def stop(self, session_id: str) -> StopResponse:
        await voice_engine.stop_session(session_id)
        return StopResponse(session_id=session_id, status="stopped")

    async def transcribe(self, session_id: str, audio_file: UploadFile) -> TranscribeResponse:
        transcription = await voice_engine.transcribe(session_id, audio_file)
        return TranscribeResponse(text=transcription)

    async def speak(self, session_id: str, text: str) -> SpeechResponse:
        audio_url = await voice_engine.synthesize(session_id, text)
        return SpeechResponse(url=audio_url, status="synthesized")

    async def status(self, session_id: str) -> StatusResponse:
        status = await voice_engine.get_status(session_id)
        return StatusResponse(**status)

    async def providers(self) -> ProvidersResponse:
        prov = await voice_engine.list_providers()
        return ProvidersResponse(**prov)

    async def live(self, session_id: str, audio_file: UploadFile) -> dict:
        """Process live voice interaction: transcribe, chat, synthesize.
        Returns a dict with transcription, response text, audio URL and session_id.
        """
        # Transcribe microphone audio
        transcription_resp = await self.transcribe(session_id, audio_file)
        if not transcription_resp.text.strip():
            return {
                "transcription": "",
                "response": "",
                "audio_url": "",
                "session_id": session_id,
            }
        # Get chat response via ChatService (requires DB session)
        from app.core.database import SessionLocal
        from app.services.chat_service import chat_service
        db = SessionLocal()
        try:
            # Use a placeholder conversation ID; the chat service will create one if needed.
            # Here we reuse the same session_id for simplicity.
            from app.schemas.chat import ChatRequest
            chat_req = ChatRequest(text=transcription_resp.text)
            tara_msg = await chat_service.handle_message(db, session_id, chat_req)
            response_text = tara_msg.text
        finally:
            db.close()
        # Synthesize speech
        audio_resp = await self.speak(session_id, response_text)
        return {
            "transcription": transcription_resp.text,
            "response": response_text,
            "audio_url": audio_resp.url,
            "session_id": session_id,
        }
voice_service = VoiceService()
