from pydantic import BaseModel, Field
from typing import Optional

class TranscribeResponse(BaseModel):
    text: str = Field(..., description="Speech-to-text decoded transcription text")

class SpeechRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Text to synthesize into vocal audio")

class SpeechResponse(BaseModel):
    url: str = Field(..., description="Vocal audio synthesis file play path/url socket")
    status: str = Field("synthesized", description="Vocal render cycle status")

class StartResponse(BaseModel):
    session_id: str = Field(..., description="Unique identifier for the voice session")

class StopResponse(BaseModel):
    session_id: str = Field(..., description="Voice session identifier that was stopped")
    status: str = Field("stopped", description="Result status of the stop operation")

class StatusResponse(BaseModel):
    state: str = Field(..., description="Current voice engine state for the session")
    error: Optional[str] = Field(None, description="Error message if state is error")

class ProvidersResponse(BaseModel):
    stt: str = Field(..., description="Name of the active Speech-to-Text provider")
    tts: str = Field(..., description="Name of the active Text-to-Speech provider")
class LiveVoiceResponse(BaseModel):
    transcription: str = Field(..., description="Transcribed text from microphone audio.")
    response: str = Field(..., description="Chatbot response text.")
    audio_url: str = Field(..., description="URL to the synthesized audio file.")
    session_id: str = Field(..., description="Voice session identifier.")

