import os
import time
import uuid
import asyncio
from loguru import logger
from fastapi import UploadFile

from .base import BaseProvider


class KokoroTTSProvider(BaseProvider):
    """TTS provider that uses gTTS (Google TTS) with:

    FIX RC-5:
    - Full try/except around the gTTS network call.
    - On any failure, returns "" (empty URL) so the frontend's own
      browser SpeechSynthesis fallback fires instead of a silent 500.
    - The synchronous gTTS call is offloaded to asyncio.to_thread()
      so it never blocks the event loop (companion to RC-2 fix).

    Named 'Kokoro' for historical compatibility; the actual engine is
    gTTS until a real offline Kokoro integration is added.
    """

    def __init__(self) -> None:
        self._voice_name: str = os.getenv("KOKORO_VOICE_NAME", "tara_female")

    @property
    def name(self) -> str:
        return "gTTS"

    async def initialize(self) -> None:
        logger.info(f"[TTS] gTTS provider initialized (voice profile: '{self._voice_name}').")

    async def shutdown(self) -> None:
        logger.info("[TTS] gTTS provider shutdown (no resources to release).")

    async def process(self, text: str) -> str:
        """Generate audio and return the URL path, or '' on any failure.

        Returns '' on failure so the caller can still surface the text response
        to the user via browser TTS — the turn is never silently dropped.
        """
        logger.info(f"[TTS_STARTED] Generating audio for: '{text[:60]}'")

        import re
        has_hindi = bool(re.search(r"[\u0900-\u097F]", text))
        lang = "hi" if has_hindi else "en"

        audio_id = uuid.uuid4().hex
        filename = f"gtts_{audio_id}.mp3"
        os.makedirs("static/audio", exist_ok=True)
        filepath = f"static/audio/{filename}"

        def _gtts_save():
            """Runs in worker thread — safe to block here."""
            from gtts import gTTS
            tts = gTTS(text=text, lang=lang, slow=False)
            tts.save(filepath)

        try:
            t0 = time.time()
            # FIX RC-2 pattern: offload synchronous network+disk call to a thread
            await asyncio.to_thread(_gtts_save)
            elapsed = time.time() - t0
            logger.info(f"[AUDIO_GENERATED] gTTS saved to '{filepath}' in {elapsed:.2f}s.")

            # Cleanup old temp audio files (non-fatal)
            try:
                for f in os.listdir("static/audio"):
                    f_path = os.path.join("static/audio", f)
                    if (f.startswith("gtts_") or f.startswith("kokoro_")) and (
                        f.endswith(".wav") or f.endswith(".mp3")
                    ):
                        if time.time() - os.path.getmtime(f_path) > 600:
                            os.remove(f_path)
            except Exception as e:
                logger.warning(f"[TTS] Audio cleanup failed (non-fatal): {e}")

            url = f"/static/audio/{filename}"
            logger.info(f"[TTS] Audio URL: {url}")
            return url

        except Exception as exc:
            # FIX RC-5: Do NOT raise — return empty string so pipeline degrades gracefully.
            # The frontend's playBackendAudio() handles missing url by falling back to
            # browser SpeechSynthesis.
            logger.error(
                f"[TTS] gTTS failed (network/rate-limit?): {exc}. "
                "Returning empty URL — browser TTS fallback will activate."
            )
            return ""
