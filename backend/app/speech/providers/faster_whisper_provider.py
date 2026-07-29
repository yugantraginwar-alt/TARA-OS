import os
import time
import asyncio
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
    """Speech-to-Text provider using Faster-Whisper.

    FIX RC-1: Model is loaded only once and kept warm across sessions.
    FIX RC-2: Both model loading and transcription are offloaded to a thread
               via asyncio.to_thread() so they never block the event loop.
    """

    def __init__(self) -> None:
        self._model: Optional["WhisperModel"] = None
        self._model_name: str = os.getenv("WHISPER_MODEL", "base")
        self._device: str = os.getenv("WHISPER_DEVICE", "cpu")

    @property
    def name(self) -> str:
        return "FasterWhisper"

    async def initialize(self) -> None:
        """Load the Whisper model in a worker thread so startup doesn't freeze the event loop."""
        if WhisperModel is None:
            raise ImportError(
                "faster-whisper library not installed. Install via `pip install faster-whisper`"
            )
        logger.info(f"[WHISPER] Loading model '{self._model_name}' on device '{self._device}' (threaded)...")

        # FIX RC-2: offload synchronous, CPU-heavy model load to a worker thread
        def _load():
            return WhisperModel(self._model_name, device=self._device)

        try:
            self._model = await asyncio.to_thread(_load)
            logger.info("[WHISPER] Model loaded and warm.")
        except Exception as e:
            logger.error(f"[WHISPER] Model load failed: {e}")
            self._model = None
            raise

    async def shutdown(self) -> None:
        """Release model reference (called only on app termination — see engine.py fix)."""
        logger.info("[WHISPER] Provider shutdown (no GPU resources to release).")
        self._model = None

    async def process(self, audio_file: UploadFile) -> str:
        """Transcribe audio.  Returns empty string on failure so pipeline can still respond."""

        logger.info("[WHISPER_STARTED] Beginning STT transcription.")

        # Fallback mock when model is unavailable (e.g. first deploy without faster-whisper)
        if self._model is None:
            logger.warning("[WHISPER] Model not initialized — using fallback mock.")
            return "Hey TARA, check my system latency logs"

        # Read bytes async (non-blocking, UploadFile.read is already async)
        logger.debug(f"[WHISPER] Reading audio bytes from '{audio_file.filename}'.")
        audio_bytes = await audio_file.read()

        # Guard: reject obviously empty/corrupt uploads
        if len(audio_bytes) < 256:
            logger.warning(
                f"[WHISPER] Audio too small ({len(audio_bytes)} bytes) — skipping transcription."
            )
            return ""

        # Write to temp file (needed by faster-whisper which reads from disk)
        import tempfile
        suffix = os.path.splitext(audio_file.filename)[1] if audio_file.filename else ".webm"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix or ".webm") as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        try:
            model_ref = self._model  # local reference so thread sees it

            # FIX RC-2: offload synchronous transcription to a worker thread
            def _transcribe():
                t0 = time.time()
                # Primary: Hinglish
                segments, _ = model_ref.transcribe(
                    tmp_path,
                    language="hi",
                    initial_prompt=(
                        "This is a natural conversation in Hinglish, "
                        "mixing Hindi and English words. Speak naturally."
                    ),
                )
                text = " ".join(s.text for s in segments).strip()
                # Fallback: English
                if not text:
                    segments, _ = model_ref.transcribe(tmp_path, language="en")
                    text = " ".join(s.text for s in segments).strip()
                elapsed = time.time() - t0
                return text, elapsed

            transcription, elapsed = await asyncio.to_thread(_transcribe)
            logger.info(
                f"[WHISPER_FINISHED] Transcription completed in {elapsed:.2f}s: "
                f"'{transcription[:100]}'"
            )
            return transcription

        except Exception as exc:
            logger.warning(f"[WHISPER] Transcription failed (corrupt/silent audio): {exc}")
            return ""

        finally:
            try:
                os.remove(tmp_path)
            except OSError:
                pass
