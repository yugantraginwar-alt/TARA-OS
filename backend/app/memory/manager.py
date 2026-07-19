"""
Memory Engine — Memory Manager Service.

Orchestrates all memory operations:
  save_memory()      — persist + index
  search_memory()    — ranked keyword search
  delete_memory()    — remove from DB + index
  update_memory()    — patch DB record + re-index
  rank_memory()      — sort by importance × recency
  inject_context()   — build formatted block for LLM system prompt
  expire_memories()  — purge expired records from DB
  merge_duplicate()  — detect and merge near-duplicate entries
  auto_extract()     — extract facts from a conversation turn
"""
from __future__ import annotations

import re
import uuid
from datetime import datetime
from typing import List, Optional, Dict, Any

from loguru import logger
from sqlalchemy.orm import Session

from app.memory.semantic_search import semantic_search
from app.models.memory import Memory
from app.repositories.memory_repository import memory_repo


# ---------------------------------------------------------------------------
# Helpers — simple fact extraction patterns
# ---------------------------------------------------------------------------

_FACT_PATTERNS = [
    # "I am / I'm a developer / engineer / student ..."
    (r"\bI(?:'m| am)\s+(a\s+)?([a-zA-Z ]{3,40})", "Fact", 0.7),
    # "my name is ..."
    (r"\bmy name is\s+([A-Za-z ]{2,30})", "Fact", 0.9),
    # "I work on / working on ..."
    (r"\bI(?:'m| am)? working on\s+([a-zA-Z0-9 _-]{3,60})", "Project", 0.75),
    # "I use / I use Python ..."
    (r"\bI use\s+([A-Za-z0-9,+ ]{2,40})", "Preference", 0.6),
    # "I like / love ..."
    (r"\bI (?:like|love|enjoy)\s+([a-zA-Z0-9 ]{3,50})", "Preference", 0.55),
    # "I want to ..."
    (r"\bI want to\s+([a-zA-Z0-9 ,]{3,60})", "Goal", 0.6),
    # "My goal is ..."
    (r"\bmy goal is\s+(?:to\s+)?([a-zA-Z0-9 ,]{3,80})", "Goal", 0.8),
]


def _extract_facts(text: str) -> List[Dict[str, Any]]:
    """Return list of extracted fact dicts from a single message."""
    facts = []
    for pattern, category, score in _FACT_PATTERNS:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            content = match.group(match.lastindex).strip(" .")
            if len(content) > 2:
                facts.append({
                    "title": f"Auto: {content[:50]}",
                    "text": content,
                    "category": category,
                    "importance_score": score,
                    "source": "auto_extracted",
                })
    return facts


# ---------------------------------------------------------------------------
# MemoryManager
# ---------------------------------------------------------------------------

class MemoryManager:
    """
    Central orchestrator for the TARA Memory Engine.

    All callers (chat_service, API routers, voice_service) should go
    through this class rather than calling memory_repo directly.
    """

    def __init__(self) -> None:
        self._index_built = False

    # ------------------------------------------------------------------
    # Lazy index bootstrap
    # ------------------------------------------------------------------

    def _ensure_index(self, db: Session) -> None:
        if not self._index_built:
            all_memories = memory_repo.get_multi(db, limit=5000)
            semantic_search.rebuild_index([
                {
                    "id": m.id,
                    "title": m.title,
                    "text": m.text,
                    "category": m.category,
                    "importance_score": m.importance_score,
                    "tags": m.tags or "",
                }
                for m in all_memories
            ])
            self._index_built = True
            logger.info(f"[MemoryManager] search index bootstrapped with {len(all_memories)} entries.")

    # ------------------------------------------------------------------
    # CRUD
    # ------------------------------------------------------------------

    def save_memory(
        self,
        db: Session,
        title: str,
        text: str,
        category: str = "Note",
        importance_score: float = 0.5,
        source: str = "user_input",
        tags: str = "",
        pinned: bool = False,
        expires_at: Optional[datetime] = None,
    ) -> Memory:
        """Persist a new memory and index it for search."""
        mem_id = f"mem-{uuid.uuid4().hex[:8]}"
        data = {
            "id": mem_id,
            "title": title,
            "text": text,
            "category": category,
            "importance_score": importance_score,
            "source": source,
            "tags": tags,
            "pinned": pinned,
            "expires_at": expires_at,
            "date": "Just now",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }
        mem = memory_repo.create(db, obj_in_data=data)
        semantic_search.index_memory(
            memory_id=mem_id,
            title=title,
            text=text,
            category=category,
            importance=importance_score,
            tags=tags,
        )
        logger.info(f"[MemoryManager] saved memory '{mem_id}': {title[:40]}")
        return mem

    def update_memory(self, db: Session, memory_id: str, **fields) -> Optional[Memory]:
        """Update a memory and re-index it."""
        mem = memory_repo.get(db, id=memory_id)
        if not mem:
            return None
        mem = memory_repo.update(db, db_obj=mem, obj_in_data=fields)
        # Re-index
        semantic_search.index_memory(
            memory_id=mem.id,
            title=mem.title,
            text=mem.text,
            category=mem.category,
            importance=mem.importance_score,
            tags=mem.tags or "",
        )
        logger.info(f"[MemoryManager] updated memory '{memory_id}'.")
        return mem

    def delete_memory(self, db: Session, memory_id: str) -> Optional[Memory]:
        """Remove from DB and search index."""
        mem = memory_repo.remove(db, id=memory_id)
        if mem:
            semantic_search.remove_from_index(memory_id)
            logger.info(f"[MemoryManager] deleted memory '{memory_id}'.")
        return mem

    # ------------------------------------------------------------------
    # Search & Ranking
    # ------------------------------------------------------------------

    def search_memory(
        self, db: Session, query: str, limit: int = 5
    ) -> List[Dict[str, Any]]:
        """Keyword search + TF-IDF ranking over all memories."""
        self._ensure_index(db)
        return semantic_search.search(query, limit=limit)

    def rank_memory(self, db: Session, limit: int = 20) -> List[Memory]:
        """Return memories sorted by importance_score × recency."""
        all_memories = memory_repo.get_multi(db, limit=500)
        # Score: importance (0.7 weight) + recency (0.3 weight)
        now = datetime.utcnow()

        def _rank(m: Memory) -> float:
            importance = m.importance_score or 0.5
            if m.created_at:
                age_days = max((now - m.created_at).days, 0)
                recency = 1.0 / (1.0 + age_days * 0.05)
            else:
                recency = 0.5
            return 0.7 * importance + 0.3 * recency

        ranked = sorted(all_memories, key=_rank, reverse=True)
        return ranked[:limit]

    def inject_context(
        self, db: Session, query: str, limit: int = 6
    ) -> str:
        """
        Return a formatted memory block ready for injection into the LLM
        system prompt.  Uses semantic search if a query is provided,
        otherwise falls back to top-ranked memories.
        """
        self._ensure_index(db)
        if query.strip():
            hits = self.search_memory(db, query, limit=limit)
            memories = [
                Memory(
                    title=h["title"],
                    text=h["text"],
                    category=h["category"],
                    importance_score=h["importance"],
                )
                for h in hits
            ]
        else:
            memories = self.rank_memory(db, limit=limit)

        if not memories:
            return "No relevant memories found."

        lines = [f"- [{m.category}] {m.title}: {m.text}" for m in memories]
        return "\n".join(lines)

    # ------------------------------------------------------------------
    # Maintenance
    # ------------------------------------------------------------------

    def expire_memories(self, db: Session) -> int:
        """Delete all memories whose expires_at is in the past. Returns count."""
        expired = memory_repo.get_expirable(db)
        count = 0
        for mem in expired:
            self.delete_memory(db, mem.id)
            count += 1
        if count:
            logger.info(f"[MemoryManager] expired {count} memories.")
        return count

    def merge_duplicate(self, db: Session, threshold: float = 0.9) -> int:
        """
        Detect near-duplicate memories by title similarity and merge them.
        Simple approach: Jaccard similarity on title tokens.
        Returns number of merges performed.
        """
        all_memories = memory_repo.get_multi(db, limit=500)
        merged = 0

        def _jaccard(a: str, b: str) -> float:
            sa = set(a.lower().split())
            sb = set(b.lower().split())
            if not sa and not sb:
                return 1.0
            return len(sa & sb) / len(sa | sb)

        ids_to_delete: set = set()
        for i, m1 in enumerate(all_memories):
            if m1.id in ids_to_delete:
                continue
            for m2 in all_memories[i + 1:]:
                if m2.id in ids_to_delete:
                    continue
                if _jaccard(m1.title, m2.title) >= threshold:
                    # Merge: keep higher importance, append texts
                    if (m2.importance_score or 0) > (m1.importance_score or 0):
                        keep, drop = m2, m1
                    else:
                        keep, drop = m1, m2
                    merged_text = f"{keep.text} | {drop.text}"
                    self.update_memory(db, keep.id, text=merged_text[:2000])
                    ids_to_delete.add(drop.id)
                    merged += 1

        for drop_id in ids_to_delete:
            self.delete_memory(db, drop_id)

        if merged:
            logger.info(f"[MemoryManager] merged {merged} duplicate memories.")
        return merged

    # ------------------------------------------------------------------
    # Auto-extraction from conversation
    # ------------------------------------------------------------------

    def auto_extract(self, db: Session, text: str, source: str = "auto_extracted") -> List[Memory]:
        """
        Extract facts from a user message and persist them as memories.
        Only saves facts not already captured (simple title dedup).
        """
        facts = _extract_facts(text)
        saved: List[Memory] = []
        existing_titles = {
            m.title.lower() for m in memory_repo.get_multi(db, limit=500)
        }
        for fact in facts:
            if fact["title"].lower() not in existing_titles:
                mem = self.save_memory(
                    db,
                    title=fact["title"],
                    text=fact["text"],
                    category=fact["category"],
                    importance_score=fact["importance_score"],
                    source=source,
                )
                saved.append(mem)
                existing_titles.add(fact["title"].lower())
                logger.info(f"[MemoryManager] auto-extracted: '{fact['title']}' ({fact['category']})")
        return saved


# Module-level singleton
memory_manager = MemoryManager()
