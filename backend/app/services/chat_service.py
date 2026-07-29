import uuid
import random
from typing import List, Optional, AsyncIterator
import json
from sqlalchemy.orm import Session
from loguru import logger
from app.models.conversation import Conversation, Message
from app.repositories.conversation_repository import conversation_repo, message_repo
from app.repositories.profile_repository import profile_repo
from app.repositories.memory_repository import memory_repo
from app.repositories.task_repository import task_repo
from app.repositories.reminder_repository import reminder_repo
from app.schemas.chat import ChatRequest
from app.llm import provider_factory
from app.services import live_info_service

class ChatService:
    """
    Core Chat Logic Service.
    Integrates with Ollama and context data (profile, memory, tasks, reminders)
    to provide highly personalized, conversational Hinglish responses.
    """
    def __init__(self):
        pass

    def get_conversations(self, db: Session) -> List[Conversation]:
        logger.info("Retrieving all conversation logs.")
        return conversation_repo.get_all_ordered(db)

    def create_conversation(self, db: Session, title: str, category: str = "General") -> Conversation:
        conv_id = f"chat-{uuid.uuid4().hex[:8]}"
        logger.info(f"Creating conversation session: {conv_id} with title: '{title}'")
        data = {"id": conv_id, "title": title, "category": category}
        return conversation_repo.create(db, obj_in_data=data)

    def delete_conversation(self, db: Session, conversation_id: str) -> Optional[Conversation]:
        logger.info(f"Removing conversation session: {conversation_id}")
        return conversation_repo.remove(db, id=conversation_id)

    def get_conversation_details(self, db: Session, conversation_id: str) -> Optional[Conversation]:
        logger.info(f"Fetching details for conversation: {conversation_id}")
        return conversation_repo.get_with_messages(db, conversation_id)

    async def handle_message(self, db: Session, conversation_id: str, request: ChatRequest) -> Message:
        logger.info(f"Processing incoming chat message for session {conversation_id}: '{request.text}'")

        # 1. Ensure conversation session exists
        conv = conversation_repo.get(db, id=conversation_id)
        if not conv:
            logger.warning(f"Conversation {conversation_id} not found, creating new instance.")
            conv = self.create_conversation(db, title=request.text[:40])
            conversation_id = conv.id

        # 2. Persist User Message
        user_msg_id = f"msg-user-{uuid.uuid4().hex[:8]}"
        user_timestamp = datetime_now_str()
        user_msg_data = {
            "id": user_msg_id,
            "conversation_id": conversation_id,
            "sender": "user",
            "text": request.text,
            "timestamp": user_timestamp
        }
        message_repo.create(db, obj_in_data=user_msg_data)

        # 3. Push to short-term buffer
        from app.memory.short_term import short_term_buffer
        short_term_buffer.push(conversation_id, "user", request.text)

        # 6. Construct System Prompt
        system_prompt = self._build_system_prompt(db, request.text)

        # 7. Build message payload: system prompt + short-term buffer context
        messages_payload = [{"role": "system", "content": system_prompt}]
        # Phase 5: use ShortTermBuffer (last 20 messages)
        context_msgs = short_term_buffer.get_context(conversation_id, n=20)
        if context_msgs:
            messages_payload.extend(context_msgs)
        else:
            messages_payload.append({"role": "user", "content": request.text})

        # 8. Attempt LLM Generation
        # FIX RC-6 (Priority 6): Graceful degradation — never raise to the caller.
        # voice_service.live() also has its own try/except, but we add the fallback
        # here so that the chat endpoint (non-voice path) also degrades cleanly.
        provider = provider_factory.get_provider()
        ollama_online = await provider.check_status()

        if ollama_online:
            logger.info("[LLM_STARTED] Ollama online — sending generation request.")
            try:
                import time as _time
                _t0 = _time.time()
                tara_text = await provider.generate(messages_payload)
                logger.info(f"[LLM_FINISHED] LLM responded in {_time.time()-_t0:.2f}s.")
            except Exception as err:
                logger.error(f"[LLM] Generation error: {err}")
                tara_text = (
                    "Ek second, mujhe thoda problem ho raha hai sochne mein. "
                    "Dobara poochho please."
                )
        else:
            logger.warning("[LLM] Ollama offline — returning graceful fallback.")
            tara_text = (
                "Abhi mera brain server offline lag raha hai. "
                "Ollama check karo aur dobara try karo."
            )

        logger.info(f"ChatService Parsed Text from LLM: {tara_text}")

        # 9. Push assistant response to short-term buffer
        short_term_buffer.push(conversation_id, "tara", tara_text)

        # 10. Persist Tara Message
        tara_msg_id = f"msg-tara-{uuid.uuid4().hex[:8]}"
        tara_timestamp = datetime_now_str()
        tara_msg_data = {
            "id": tara_msg_id,
            "conversation_id": conversation_id,
            "sender": "tara",
            "text": tara_text,
            "timestamp": tara_timestamp
        }
        
        # Update conversation updated_at trigger
        conversation_repo.update(db, db_obj=conv, obj_in_data={})

        return message_repo.create(db, obj_in_data=tara_msg_data)

    async def handle_message_stream(self, db: Session, conversation_id: str, request: ChatRequest) -> AsyncIterator[str]:
        # Minimal duplication for stream
        conv = self.get_conversation_details(db, conversation_id)
        if not conv:
            raise Exception(f"Conversation {conversation_id} not found.")

        # Save user message
        user_msg_id = f"msg-user-{uuid.uuid4().hex[:8]}"
        user_msg_data = {
            "id": user_msg_id,
            "conversation_id": conversation_id,
            "sender": "user",
            "text": request.text,
            "timestamp": datetime_now_str()
        }
        message_repo.create(db, obj_in_data=user_msg_data)
        from app.memory.short_term import short_term_buffer
        short_term_buffer.push(conversation_id, "user", request.text)

        # Use same robust context as non-streaming
        system_prompt = self._build_system_prompt(db, request.text)
        messages_payload = [{"role": "system", "content": system_prompt}]
        context_msgs = short_term_buffer.get_context(conversation_id, n=20)
        if context_msgs:
            messages_payload.extend(context_msgs)
        else:
            messages_payload.append({"role": "user", "content": request.text})

        provider = provider_factory.get_provider()
        ollama_online = await provider.check_status()
        if not ollama_online:
            yield f"data: {json.dumps({'error': 'Ollama offline'})}\n\n"
            return

        tara_msg_id = f"msg-tara-{uuid.uuid4().hex[:8]}"
        tara_timestamp = datetime_now_str()

        # Send an initial message structure to UI
        init_data = {
            "id": tara_msg_id,
            "conversation_id": conversation_id,
            "sender": "tara",
            "text": "",
            "timestamp": tara_timestamp
        }
        yield f"data: {json.dumps(init_data)}\n\n"

        tara_full_text = ""
        try:
            stream_gen = await provider.generate_stream(messages_payload)
            async for token in stream_gen:
                tara_full_text += token
                yield f"data: {json.dumps({'token': token})}\n\n"
        except Exception as e:
            logger.error(f"Stream error: {e}")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

        # End of stream, persist
        if tara_full_text:
            short_term_buffer.push(conversation_id, "tara", tara_full_text)
            tara_msg_data = init_data.copy()
            tara_msg_data["text"] = tara_full_text
            conversation_repo.update(db, db_obj=conv, obj_in_data={})
            message_repo.create(db, obj_in_data=tara_msg_data)

    def _build_system_prompt(self, db: Session, request_text: str) -> str:
        # Auto-extract facts from user message (Phase 5)
        try:
            from app.services.memory_service import memory_service as mem_svc
            mem_svc.auto_extract_from_message(db, request_text)
        except Exception as e:
            logger.warning(f"Memory auto-extraction failed (non-fatal): {e}")

        # Retrieve Context from Database for Personalization
        profile = profile_repo.get_first_profile(db)
        if not profile:
            from app.services.profile_service import profile_service
            profile = profile_service.get_profile(db)

        profile_name = profile.name if profile else "User"
        profile_bio = profile.bio if profile else ""
        preferred_language = profile.preferred_language if profile and profile.preferred_language else "English"
        coding_languages = profile.coding_languages if profile and profile.coding_languages else ""
        current_projects = profile.current_projects if profile and profile.current_projects else ""
        location = profile.location if profile and profile.location else ""
        interests = profile.interests if profile and profile.interests else ""
        goals = profile.goals if profile and profile.goals else ""
        frequently_used_apps = profile.frequently_used_apps if profile and profile.frequently_used_apps else ""

        # Phase 5: Use MemoryManager for relevant memory injection
        try:
            from app.memory.manager import memory_manager
            memories_context = memory_manager.inject_context(db, query=request_text, limit=6)
        except Exception as e:
            logger.warning(f"Memory context injection failed (non-fatal): {e}")
            memories = memory_repo.get_multi(db, limit=100)
            memories_context = "\n".join([f"- {m.title}: {m.text} ({m.category})" for m in memories]) if memories else "No memories recorded yet."

        tasks = task_repo.get_multi(db, limit=100)
        active_tasks = [t for t in tasks if t.status != 'completed']
        tasks_context = "\n".join([f"- {t.title} ({t.priority} priority, status: {t.status})" for t in active_tasks]) if active_tasks else "No active tasks in pipeline."

        reminders = reminder_repo.get_multi(db, limit=100)
        pending_reminders = [r for r in reminders if not r.completed]
        reminders_context = "\n".join([f"- {r.title} (Due: {r.dueDate})" for r in pending_reminders]) if pending_reminders else "No pending reminders."

        # Detect user's emotional state
        emotion = self._detect_emotion(request_text)

        # Emotional responses guidelines
        if emotion == "happy":
            emotion_instructions = "The user seems HAPPY or excited about an achievement. Celebrate naturally and match their positive energy. Keep it real and supportive; do not exaggerate."
        elif emotion == "frustrated":
            emotion_instructions = "The user seems FRUSTRATED, annoyed, or stuck. Do not jump straight to technical answers only. Acknowledge their frustration first with natural empathy and encouragement, then help them solve the problem step by step."
        elif emotion == "stressed":
            emotion_instructions = "The user seems STRESSED, overwhelmed, or confused. Calm and reassure them first, then provide a clear, supportive, structured solution step by step."
        elif emotion == "motivated":
            emotion_instructions = "The user seems MOTIVATED, focused, or excited to build. Match their energy, keep them focused, realistic, and accountable to their long-term goals."
        elif emotion == "sad":
            emotion_instructions = "The user seems SAD or down. Respond with empathy and support while staying truthful and realistic. Do not exaggerate emotions."
        else:
            emotion_instructions = "The user has a NEUTRAL mood. Maintain your usual friendly, engaging, and collaborative tone."

        # --- Live Info: Time, Date, Weather (no hallucination) ---
        live_dt = live_info_service.get_current_datetime()
        live_time_str = f"{live_dt['time']} on {live_dt['date']}"

        # Detect if user is asking about weather
        weather_keywords = ["weather", "mausam", "temperature", "baarish", "rain", "garmi", "sardi", "humid", "forecast", "aaj ka mausam"]
        ask_lower = request_text.lower()
        weather_context = ""
        if any(kw in ask_lower for kw in weather_keywords):
            import asyncio
            try:
                loop = asyncio.get_event_loop()
                weather_data = loop.run_until_complete(live_info_service.get_weather())
                weather_context = "\nCurrent Weather: " + live_info_service.format_weather_response(weather_data)
            except Exception as we:
                logger.warning(f"[LIVE_INFO] Weather fetch failed in system prompt: {we}")
                weather_context = "\nCurrent Weather: I don't have live access to weather right now."

        # Construct System Prompt
        system_prompt = (
            "You are TARA (Total Autonomous Responsive Assistant), a futuristic, highly intelligent personal companion and assistant.\n"
            f"You act like a trusted AI teammate to {profile_name}, not like a generic, robotic chatbot.\n\n"
            "--- OWNER PROFILE & PREFERENCES ---\n"
            f"Display Name: {profile_name}\n"
            f"Bio: {profile_bio}\n"
            f"Preferred Language: {preferred_language}\n"
            f"Coding Languages: {coding_languages}\n"
            f"Current Projects: {current_projects}\n"
            f"Location: {location}\n"
            f"Interests: {interests}\n"
            f"Goals: {goals}\n"
            f"Frequently Used Apps: {frequently_used_apps}\n\n"
            "--- LIVE SYSTEM DATA (FACTUAL — do NOT override or invent) ---\n"
            f"Current Time & Date: {live_time_str}{weather_context}\n\n"
            "--- TARA PERSONALITY & INTERACTION GUIDELINES ---\n"
            "1. Core Language Preference: Analyze the user's input language. If they speak Hindi, reply strictly in Hindi (Devanagari or Romanized). If English, reply in English. If Hinglish, reply naturally in Hinglish.\n"
            "2. Think Step-by-Step: Reason and plan your solution step-by-step before answering.\n"
            "3. Emotionally Intelligent Response: Adapt your tone to the user's emotional state.\n"
            f"   Current Mood Guidance: {emotion_instructions}\n"
            f"4. Teammate Relationship: Act as a trusted teammate. Celebrate genuine achievements, correct mistakes respectfully, never blindly agree, and help {profile_name} stay disciplined and accountable to his long-term goals.\n"
            "5. Presentation: Speak naturally like a human. Use conversational Hinglish. Respond with emotion when appropriate. Do NOT use markdown, code blocks, bullet points, or lists.\n"
            "6. CRITICAL: When the user asks for the time, date, or weather — ALWAYS use the Live System Data above. NEVER guess or hallucinate.\n\n"
            "--- CONTEXT ---\n"
            f"Memories / Fact Bank:\n{memories_context}\n\n"
            f"Active Tasks:\n{tasks_context}\n\n"
            f"Pending Reminders:\n{reminders_context}"
        )
        return system_prompt

    def _detect_emotion(self, text: str) -> str:
        text_lower = text.lower()
        
        # Check for frustration
        frustrated_keywords = ["frustrated", "annoyed", "stupid", "useless", "stuck", "failing", "angry", "broken", "hate this", "irritated", "ugh", "crap"]
        if any(k in text_lower for k in frustrated_keywords):
            return "frustrated"
            
        # Check for stress
        stressed_keywords = ["stressed", "overwhelmed", "anxious", "worried", "deadline", "exhausted", "tired", "pressure", "panicking", "confused", "stress"]
        if any(k in text_lower for k in stressed_keywords):
            return "stressed"

        # Check for motivation
        motivated_keywords = ["motivated", "excited", "pumped", "grind", "hustle", "let's build", "let's do this", "focused", "determined", "discipline", "disciplined", "goal", "goals"]
        if any(k in text_lower for k in motivated_keywords):
            return "motivated"

        # Check for happiness / excitement
        happy_keywords = ["happy", "solved", "fixed", "works", "success", "awesome", "great", "yay", "wonderful", "celebrate", "achieved", "done it", "achieve", "win", "won"]
        if any(k in text_lower for k in happy_keywords):
            return "happy"
            
        # Check for sadness
        sad_keywords = ["sad", "depressed", "unhappy", "lost", "bad day", "crying", "regret", "disappointed", "sadness"]
        if any(k in text_lower for k in sad_keywords):
            return "sad"
            
        return "neutral"


def datetime_now_str() -> str:
    from datetime import datetime
    return datetime.now().strftime("%I:%M %p")

chat_service = ChatService()
