from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.conversation import Conversation, Message
from app.repositories.base_repository import BaseRepository

class ConversationRepository(BaseRepository[Conversation]):
    def __init__(self):
        super().__init__(Conversation)

    def get_with_messages(self, db: Session, conversation_id: str) -> Optional[Conversation]:
        return db.query(self.model).filter(self.model.id == conversation_id).first()

    def get_all_ordered(self, db: Session, skip: int = 0, limit: int = 50) -> List[Conversation]:
        # Return conversations sorted by their updated_at timestamps
        return (
            db.query(self.model)
            .order_by(self.model.updated_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

class MessageRepository(BaseRepository[Message]):
    def __init__(self):
        super().__init__(Message)

    def get_by_conversation(self, db: Session, conversation_id: str) -> List[Message]:
        return db.query(self.model).filter(self.model.conversation_id == conversation_id).all()

conversation_repo = ConversationRepository()
message_repo = MessageRepository()
