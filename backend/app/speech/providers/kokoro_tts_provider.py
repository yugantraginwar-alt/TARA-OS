import os
import uuid
from loguru import logger
from fastapi import UploadFile

from .base import BaseProvider


class KokoroTTSProvider(BaseProvider):
    """Offline TTS provider using Kokoro (simulated).
    In a real implementation this would interface with the Kokoro engine; here we generate a mock URL.
    """

    def __init__(self) -> None:
        self._voice_name: str = os.getenv("KOKORO_VOICE_NAME", "tara_female")
        # In a full implementation we would load model files here.

    @property
    def name(self) -> str:
        return "KokoroTTS"

    async def initialize(self) -> None:
        # Simulate initialization delay/log.
        logger.info(f"Initializing Kokoro TTS provider with voice '{self._voice_name}'.")
        # No real model to load.

    async def shutdown(self) -> None:
        logger.info("Kokoro TTS provider shutdown.")
        # No resources to release.

    async def process(self, text: str) -> str:
        """Generate audio URL using Google TTS for high reliability and native Hindi female voice.
        """
        import re
        import uuid
        from gtts import gTTS
        
        # Check for Devanagari characters to detect Hindi
        has_hindi = bool(re.search(r'[\u0900-\u097F]', text))
        lang = 'hi' if has_hindi else 'en'
        
        # Generate audio using Google TTS
        tts = gTTS(text=text, lang=lang, slow=False)
        
        audio_id = uuid.uuid4().hex
        filename = f"gtts_{audio_id}.mp3"
        os.makedirs("static/audio", exist_ok=True)
        filepath = f"static/audio/{filename}"
        
        # Save to mp3 file
        tts.save(filepath)

        # Cleanup old temporary audio files (older than 10 minutes)
        import time
        try:
            for f in os.listdir("static/audio"):
                f_path = os.path.join("static/audio", f)
                if (f.startswith("kokoro_") or f.startswith("gtts_")) and (f.endswith(".wav") or f.endswith(".mp3")):
                    if time.time() - os.path.getmtime(f_path) > 600:
                        os.remove(f_path)
        except Exception as e:
            logger.warning(f"Failed to cleanup old audio files: {e}")

        url = f"/static/audio/{filename}"
        logger.info(f"gTTS generated URL: {url} for text: {text[:30]}")
        return url
