from datetime import datetime
from typing import List, Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.models.memory import Memory
from app.repositories.base_repository import BaseRepository


class MemoryRepository(BaseRepository[Memory]):
    def __init__(self):
        super().__init__(Memory)

    def get_pinned(self, db: Session) -> List[Memory]:
        return db.query(self.model).filter(self.model.pinned == True).all()

    def get_by_category(self, db: Session, category: str) -> List[Memory]:
        return db.query(self.model).filter(self.model.category == category).all()

    def get_by_importance(self, db: Session, min_score: float = 0.7, limit: int = 50) -> List[Memory]:
        """Return memories above an importance threshold, highest first."""
        return (
            db.query(self.model)
            .filter(self.model.importance_score >= min_score)
            .order_by(self.model.importance_score.desc())
            .limit(limit)
            .all()
        )

    def search_by_keyword(self, db: Session, query: str, limit: int = 20) -> List[Memory]:
        """Simple LIKE-based keyword search across title and text."""
        term = f"%{query}%"
        return (
            db.query(self.model)
            .filter(
                or_(
                    self.model.title.ilike(term),
                    self.model.text.ilike(term),
                    self.model.tags.ilike(term),
                )
            )
            .order_by(self.model.importance_score.desc())
            .limit(limit)
            .all()
        )

    def get_expirable(self, db: Session) -> List[Memory]:
        """Return memories whose expires_at is in the past."""
        now = datetime.utcnow()
        return (
            db.query(self.model)
            .filter(
                self.model.expires_at != None,  # noqa: E711
                self.model.expires_at < now,
            )
            .all()
        )

    def delete_expired(self, db: Session) -> int:
        """Delete all expired memories and return count removed."""
        expired = self.get_expirable(db)
        count = len(expired)
        for mem in expired:
            db.delete(mem)
        if count:
            db.commit()
        return count

    def get_all_ordered(self, db: Session, limit: int = 200) -> List[Memory]:
        """Return all memories ordered by importance desc then created_at desc."""
        return (
            db.query(self.model)
            .order_by(
                self.model.importance_score.desc(),
                self.model.created_at.desc(),
            )
            .limit(limit)
            .all()
        )


memory_repo = MemoryRepository()

