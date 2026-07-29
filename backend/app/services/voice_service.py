import time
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

    FIX RC-7 (Priority 7): live() now has per-stage try/except so a failure
    in chat or TTS does not discard an already-successful transcription.
    Partial results (transcript, text-only, or transcript+text without audio)
    are always returned to the frontend.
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
        """Process a complete voice turn: STT → LLM → TTS.

        Each stage is independently guarded so partial results always reach
        the frontend.  A failure in stage 2 or 3 no longer silently discards
        a successful stage 1.

        Returns a dict with:
          transcription – what the user said (always present if STT succeeded)
          response      – TARA's reply text  (present if LLM succeeded)
          audio_url     – URL of the audio   (present if TTS succeeded, else "")
          session_id    – echo of the session
          error         – populated only when one or more stages partially failed
        """
        logger.info(f"[BACKEND_RECEIVED_AUDIO] live() called for session '{session_id}'.")
        turn_start = time.time()

        # ── Stage 1: STT (Whisper) ────────────────────────────────────────────
        transcription = ""
        try:
            transcription_resp = await self.transcribe(session_id, audio_file)
            transcription = transcription_resp.text.strip()
            logger.info(f"[TRANSCRIPT_GENERATED] '{transcription[:100]}'")
        except Exception as exc:
            logger.error(f"[PIPELINE] STT stage failed: {exc}")
            return {
                "transcription": "",
                "response": "",
                "audio_url": "",
                "session_id": session_id,
                "error": f"STT failed: {exc}",
            }

        # Empty transcription → silent audio or background noise, just restart
        if not transcription:
            logger.info("[PIPELINE] Empty transcription — returning silently to listening mode.")
            return {
                "transcription": "",
                "response": "",
                "audio_url": "",
                "session_id": session_id,
            }

        # ── Stage 2: LLM ─────────────────────────────────────────────────────
        response_text = ""
        llm_error: Optional[str] = None
        from app.core.database import SessionLocal
        from app.services.chat_service import chat_service
        from app.schemas.chat import ChatRequest

        db = SessionLocal()
        try:
            logger.info(f"[LLM_STARTED] Sending to LLM: '{transcription[:80]}'")
            llm_t0 = time.time()
            chat_req = ChatRequest(text=transcription)
            tara_msg = await chat_service.handle_message(db, session_id, chat_req)
            response_text = tara_msg.text
            logger.info(
                f"[LLM_FINISHED] LLM responded in {time.time()-llm_t0:.2f}s: "
                f"'{response_text[:100]}'"
            )
        except Exception as exc:
            llm_error = str(exc)
            logger.error(f"[PIPELINE] LLM stage failed: {exc}")
            # Graceful degradation: still return the transcript
            response_text = "Mujhe abhi apne brain se connect karne mein problem aa rahi hai. Thoda wait karo."
        finally:
            db.close()

        # ── Stage 3: TTS ──────────────────────────────────────────────────────
        audio_url = ""
        tts_error: Optional[str] = None
        if response_text:
            try:
                logger.info(f"[TTS_STARTED] Synthesizing speech for session '{session_id}'.")
                audio_resp = await self.speak(session_id, response_text)
                audio_url = audio_resp.url
                if audio_url:
                    logger.info(f"[AUDIO_GENERATED] Audio URL: {audio_url}")
                else:
                    logger.warning("[PIPELINE] TTS returned empty URL — frontend will use browser TTS.")
            except Exception as exc:
                tts_error = str(exc)
                logger.error(f"[PIPELINE] TTS stage failed: {exc}")
                audio_url = ""

        elapsed = time.time() - turn_start
        logger.info(f"[PIPELINE] Full turn completed in {elapsed:.2f}s.")

        result: dict = {
            "transcription": transcription,
            "response": response_text,
            "audio_url": audio_url,
            "session_id": session_id,
        }
        if llm_error or tts_error:
            result["error"] = " | ".join(filter(None, [llm_error, tts_error]))

        return result


voice_service = VoiceService()
