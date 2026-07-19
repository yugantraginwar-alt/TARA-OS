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
        """Generate a mock audio URL for the given text.
        Returns a URL that can be served statically or via a placeholder endpoint.
        """
        from kokoro import KPipeline
        import soundfile as sf
        import uuid
        # Initialize pipeline (use default female voice "af_sarah")
        pipeline = KPipeline(lang_code='a')  # 'a' = English (American)
        # Generate audio generator
        generator = pipeline(text, voice='af_sarah')
        # Collect audio chunks
        audio_chunks = []
        for _, _, audio in generator:
            audio_chunks.append(audio)
        # Concatenate
        import numpy as np
        audio_numpy_chunks = []
        for chunk in audio_chunks:
            if hasattr(chunk, 'numpy'):
                audio_numpy_chunks.append(chunk.numpy())
            else:
                audio_numpy_chunks.append(chunk)
        full_audio = np.concatenate(audio_numpy_chunks)
        # Save to wav file
        audio_id = uuid.uuid4().hex
        filename = f"kokoro_{audio_id}.wav"
        os.makedirs("static/audio", exist_ok=True)
        filepath = f"static/audio/{filename}"
        # Write using soundfile (expects numpy array and samplerate)
        sf.write(filepath, full_audio, 24000)

        # Cleanup old temporary audio files (older than 10 minutes)
        import time
        try:
            for f in os.listdir("static/audio"):
                f_path = os.path.join("static/audio", f)
                if f.startswith("kokoro_") and f.endswith(".wav"):
                    if time.time() - os.path.getmtime(f_path) > 600:
                        os.remove(f_path)
        except Exception as e:
            logger.warning(f"Failed to cleanup old audio files: {e}")

        url = f"/static/audio/{filename}"
        logger.info(f"Kokoro TTS generated URL: {url} for text: {text[:30]}")
        return url
