from fastapi import APIRouter, UploadFile, File, Body, status
from typing import Any

from app.schemas.voice import (
    TranscribeResponse,
    SpeechRequest,
    SpeechResponse,
    StartResponse,
    StopResponse,
    StatusResponse,
    ProvidersResponse,
    LiveVoiceResponse,
)
from app.services.voice_service import voice_service

router = APIRouter(tags=["Vocal Telemetry"])

# Session management endpoints
@router.post("/voice/start", response_model=StartResponse, status_code=status.HTTP_200_OK)
async def start_voice_session() -> StartResponse:
    """Create a new voice session and return its identifier."""
    return await voice_service.start()

@router.post("/voice/stop", response_model=StopResponse, status_code=status.HTTP_200_OK)
async def stop_voice_session(session_id: str = Body(..., embed=True)) -> StopResponse:
    """Stop an existing voice session identified by ``session_id``."""
    return await voice_service.stop(session_id)

@router.get("/voice/status/{session_id}", response_model=StatusResponse, status_code=status.HTTP_200_OK)
async def get_voice_status(session_id: str) -> StatusResponse:
    """Retrieve current status of a voice session."""
    return await voice_service.status(session_id)

@router.get("/voice/providers", response_model=ProvidersResponse, status_code=status.HTTP_200_OK)
async def list_voice_providers() -> ProvidersResponse:
    """List the active STT and TTS providers used by the engine."""
    return await voice_service.providers()

# Core speech endpoints (require session)
@router.post("/voice/{session_id}/transcribe", response_model=TranscribeResponse, status_code=status.HTTP_200_OK)
async def transcribe_audio_file(session_id: str, file: UploadFile = File(...)) -> TranscribeResponse:
    """Transcribe uploaded audio within a session."""
    return await voice_service.transcribe(session_id, file)

@router.post("/voice/transcribe", response_model=TranscribeResponse, status_code=status.HTTP_200_OK)
async def transcribe_direct(session_id: str = Body("default"), file: UploadFile = File(...)) -> TranscribeResponse:
    """Direct transcribe endpoint fallback."""
    return await voice_service.transcribe(session_id, file)

@router.post("/voice/{session_id}/speak", response_model=SpeechResponse, status_code=status.HTTP_200_OK)
async def synthesize_speech_text(session_id: str, request: SpeechRequest) -> SpeechResponse:
    """Synthesize speech for given text within a session."""
    return await voice_service.speak(session_id, request.text)

@router.post("/voice/live", response_model=LiveVoiceResponse, status_code=status.HTTP_200_OK)
async def live_voice(session_id: str = Body(..., embed=True), file: UploadFile = File(...)) -> LiveVoiceResponse:
    """Process live voice interaction: transcribe, chat, synthesize.
    Returns transcription, response text, audio URL, and session_id.
    """
    result = await voice_service.live(session_id, file)
    return LiveVoiceResponse(**result)

