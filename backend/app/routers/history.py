"""
Conversation History Router.
Provides paginated access to all stored conversations and their messages.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.chat import ConversationSchema
from app.repositories.conversation_repository import conversation_repo

router = APIRouter(prefix="/conversation", tags=["Conversation History"])


@router.get("/history", response_model=List[ConversationSchema])
def get_conversation_history(
    limit: int = Query(50, ge=1, le=200),
    skip: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """
    Paginated list of all past conversations, ordered by most recent first.
    """
    return conversation_repo.get_all_ordered(db, skip=skip, limit=limit)


@router.get("/history/{conversation_id}", response_model=ConversationSchema)
def get_conversation_detail(conversation_id: str, db: Session = Depends(get_db)):
    """
    Retrieve a single conversation with all its messages.
    """
    conv = conversation_repo.get_with_messages(db, conversation_id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Conversation '{conversation_id}' not found."
        )
    return conv


@router.delete("/history/{conversation_id}", status_code=status.HTTP_200_OK)
def delete_conversation(conversation_id: str, db: Session = Depends(get_db)):
    """
    Delete a conversation and all its messages.
    """
    conv = conversation_repo.remove(db, id=conversation_id)
    if not conv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Conversation '{conversation_id}' not found."
        )
    return {"status": "deleted", "id": conversation_id}
