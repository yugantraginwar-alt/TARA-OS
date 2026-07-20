import os
import io
from typing import Optional
from loguru import logger
from fastapi import UploadFile

from .base import BaseProvider

try:
    from faster_whisper import WhisperModel
except ImportError:
    WhisperModel = None
    logger.warning("faster-whisper library not installed; WhisperProvider will use fallback mock.")


class FasterWhisperSTTProvider(BaseProvider):
    """Speech‑to‑Text provider using Faster‑Whisper.
    It loads a model based on the WHISPER_MODEL and WHISPER_DEVICE env vars.
    If the library is unavailable, it falls back to a deterministic mock transcription.
    """

    def __init__(self) -> None:
        self._model: Optional["WhisperModel"] = None
        self._model_name: str = os.getenv("WHISPER_MODEL", "base")
        self._device: str = os.getenv("WHISPER_DEVICE", "cpu")

    @property
    def name(self) -> str:
        return "FasterWhisper"

    async def initialize(self) -> None:
        if WhisperModel is None:
            raise ImportError('faster-whisper library not installed. Install via `pip install faster-whisper`')
        logger.info(f"Loading Whisper model '{self._model_name}' on device '{self._device}'.")
        self._model = WhisperModel(self._model_name, device=self._device)
        logger.info('Whisper model loaded successfully.')

    async def shutdown(self) -> None:
        # No explicit resource to free for WhisperModel.
        logger.info("Whisper provider shutdown (no resources to release).")
        self._model = None

    async def process(self, audio_file: UploadFile) -> str:
        if self._model is None:
            logger.warning("Whisper model is not initialized. Using fallback mock transcription.")
            return "Hey TARA, check my system latency logs"



        # Read file content into memory.
        logger.debug(f"Reading audio file '{audio_file.filename}' for Whisper transcription.")
        audio_bytes = await audio_file.read()

        # Guard against empty or corrupt uploads (e.g. browser sends 0-byte webm)
        if len(audio_bytes) < 256:
            logger.warning(f"Audio file '{audio_file.filename}' is too small ({len(audio_bytes)} bytes) – skipping transcription.")
            return ""

        # Save uploaded file to a temporary location for Whisper processing
        import tempfile, os
        suffix = os.path.splitext(audio_file.filename)[1] if audio_file.filename else '.webm'
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix or '.webm') as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name
        try:
            logger.info("Running Whisper transcription (may take a few seconds).")
            # Primary attempt: Force hi (Hindi/Hinglish) with prompt
            segments, info = self._model.transcribe(
                tmp_path, 
                language="hi",
                initial_prompt="This is a natural conversation in Hinglish, mixing Hindi and English words. Speak naturally."
            )
            transcription = " ".join([segment.text for segment in segments]).strip()
            
            # Fallback to en if transcription fails or is empty
            if not transcription:
                logger.warning("Hinglish transcription empty. Falling back to 'en'.")
                segments, info = self._model.transcribe(tmp_path, language="en")
                transcription = " ".join([segment.text for segment in segments]).strip()
                
            logger.info(f"Whisper transcription completed: {transcription[:100]}")
            return transcription
        except Exception as exc:
            logger.warning(f"Whisper transcription failed (possibly corrupt audio): {exc}")
            return ""
        finally:
            # Clean up temporary file
            try:
                os.remove(tmp_path)
            except OSError:
                pass

