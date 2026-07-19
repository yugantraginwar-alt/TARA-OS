import uuid
from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from loguru import logger

from app.models.memory import Memory
from app.repositories.memory_repository import memory_repo
from app.schemas.memory import MemoryCreate, MemoryUpdate
from app.memory.manager import memory_manager


class MemoryService:
    """
    Public-facing Memory Service.
    Thin adapter layer between API routers and the MemoryManager orchestrator.
    """

    def __init__(self):
        pass

    # ------------------------------------------------------------------
    # Standard CRUD
    # ------------------------------------------------------------------

    def get_memories(self, db: Session, category: Optional[str] = None) -> List[Memory]:
        logger.info(f"Listing memory nodes. Filter category: {category or 'All'}")
        if category:
            return memory_repo.get_by_category(db, category)
        return memory_repo.get_all_ordered(db)

    def create_memory(self, db: Session, memory_in: MemoryCreate) -> Memory:
        logger.info(f"Ingesting memory node '{memory_in.title}'")
        return memory_manager.save_memory(
            db,
            title=memory_in.title,
            text=memory_in.text,
            category=memory_in.category,
            importance_score=memory_in.importance_score,
            source=memory_in.source,
            tags=memory_in.tags,
            pinned=memory_in.pinned,
            expires_at=memory_in.expires_at,
        )

    def update_memory(self, db: Session, id: str, memory_in: MemoryUpdate) -> Optional[Memory]:
        logger.info(f"Updating memory facts weights for ID: {id}")
        update_data = memory_in.model_dump(exclude_unset=True)
        if not update_data:
            return memory_repo.get(db, id=id)
        return memory_manager.update_memory(db, id, **update_data)

    def delete_memory(self, db: Session, id: str) -> Optional[Memory]:
        logger.info(f"Purging memory ID: {id}")
        return memory_manager.delete_memory(db, id)

    # ------------------------------------------------------------------
    # Search & Ranking
    # ------------------------------------------------------------------

    def search_memories(self, db: Session, query: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Ranked keyword + TF-IDF search over all memories."""
        logger.info(f"Searching memories for query: '{query}'")
        return memory_manager.search_memory(db, query, limit=limit)

    def get_ranked_memories(self, db: Session, limit: int = 20) -> List[Memory]:
        """Return memories ranked by importance × recency."""
        return memory_manager.rank_memory(db, limit=limit)

    def get_context_block(self, db: Session, query: str = "") -> str:
        """Return formatted memory context for LLM injection."""
        return memory_manager.inject_context(db, query)

    # ------------------------------------------------------------------
    # Maintenance
    # ------------------------------------------------------------------

    def expire_old_memories(self, db: Session) -> int:
        return memory_manager.expire_memories(db)

    def merge_duplicates(self, db: Session) -> int:
        return memory_manager.merge_duplicate(db)

    # ------------------------------------------------------------------
    # Auto-extraction
    # ------------------------------------------------------------------

    def auto_extract_from_message(self, db: Session, text: str) -> List[Memory]:
        """Extract and persist facts from a user message."""
        return memory_manager.auto_extract(db, text)


memory_service = MemoryService()

