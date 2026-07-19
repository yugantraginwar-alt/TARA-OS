from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.chat import ChatRequest, ConversationSchema, MessageSchema
from app.services.chat_service import chat_service
from loguru import logger

router = APIRouter(prefix="/chat", tags=["Cognitive Chat"])

@router.get("/sessions", response_model=List[ConversationSchema])
def get_chat_sessions(db: Session = Depends(get_db)):
    """
    List all active conversation sessions.
    """
    return chat_service.get_conversations(db)

@router.post("/sessions", response_model=ConversationSchema, status_code=status.HTTP_201_CREATED)
def create_chat_session(title: str, category: str = "General", db: Session = Depends(get_db)):
    """
    Open a new conversation thread.
    """
    return chat_service.create_conversation(db, title, category)

@router.get("/sessions/{session_id}", response_model=ConversationSchema)
def get_chat_session_details(session_id: str, db: Session = Depends(get_db)):
    """
    Retrieve message history for a specific conversation session.
    """
    conv = chat_service.get_conversation_details(db, session_id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Conversation session '{session_id}' not found."
        )
    return conv

@router.delete("/sessions/{session_id}", status_code=status.HTTP_200_OK)
def delete_chat_session(session_id: str, db: Session = Depends(get_db)):
    """
    Purge a conversation session and its message logs.
    """
    conv = chat_service.delete_conversation(db, session_id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Conversation session '{session_id}' not found."
        )
    return {"status": "purged", "id": session_id}

from fastapi.responses import StreamingResponse

@router.post("/sessions/{session_id}/message")
async def send_chat_message(session_id: str, request: ChatRequest, db: Session = Depends(get_db)):
    """
    Send a user message. Streams the response back to the frontend.
    """
    return StreamingResponse(
        chat_service.handle_message_stream(db, session_id, request),
        media_type="text/event-stream"
    )
