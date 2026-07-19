"""
Memory Engine — Semantic Search Layer.

Provides keyword-based search with TF-IDF-style ranking.
Interface is embedding-ready: each method accepts an optional `embedding`
parameter so future GPU-based vector search can be dropped in with zero
interface changes.
"""
from __future__ import annotations

import math
import re
from collections import Counter, defaultdict
from typing import List, Optional, Dict, Any
from loguru import logger


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _tokenize(text: str) -> List[str]:
    """Lowercase alphanumeric token extraction."""
    return re.findall(r"[a-z0-9]+", text.lower())


def _tf(tokens: List[str]) -> Dict[str, float]:
    """Term frequency map for a token list."""
    if not tokens:
        return {}
    counts = Counter(tokens)
    total = len(tokens)
    return {tok: count / total for tok, count in counts.items()}


# ---------------------------------------------------------------------------
# Semantic Search (Keyword + TF-IDF)
# ---------------------------------------------------------------------------

class SemanticSearch:
    """
    In-process keyword search index over Memory records.

    Scoring:  TF-IDF cosine similarity (no external dependencies).
    Embedding interface: `embedding` parameters reserved for future
    dense-vector upgrade (e.g. sentence-transformers / Ollama embeddings).
    """

    def __init__(self) -> None:
        # doc_id → {"title": str, "text": str, "tf": Dict, "category": str, "importance": float}
        self._index: Dict[str, Dict[str, Any]] = {}
        # token → set of doc_ids  (inverted index)
        self._inv: Dict[str, set] = defaultdict(set)

    # ------------------------------------------------------------------
    # Index management
    # ------------------------------------------------------------------

    def index_memory(
        self,
        memory_id: str,
        title: str,
        text: str,
        category: str = "",
        importance: float = 0.5,
        tags: str = "",
        embedding: Optional[List[float]] = None,   # reserved
    ) -> None:
        """Add or update a memory record in the search index."""
        combined = f"{title} {text} {tags} {category}"
        tokens = _tokenize(combined)
        tf = _tf(tokens)

        self._index[memory_id] = {
            "title": title,
            "text": text,
            "category": category,
            "importance": importance,
            "tf": tf,
            "tokens": set(tokens),
            "embedding": embedding,
        }
        for tok in set(tokens):
            self._inv[tok].add(memory_id)

        logger.debug(f"[SemanticSearch] indexed memory '{memory_id}' ({len(tokens)} tokens).")

    def remove_from_index(self, memory_id: str) -> None:
        """Remove a memory record from the index."""
        entry = self._index.pop(memory_id, None)
        if entry:
            for tok in entry.get("tokens", set()):
                self._inv[tok].discard(memory_id)
            logger.debug(f"[SemanticSearch] removed '{memory_id}' from index.")

    def rebuild_index(self, memories: List[Dict[str, Any]]) -> None:
        """Full index rebuild from a list of memory dicts."""
        self._index.clear()
        self._inv.clear()
        for m in memories:
            self.index_memory(
                memory_id=m["id"],
                title=m.get("title", ""),
                text=m.get("text", ""),
                category=m.get("category", ""),
                importance=m.get("importance_score", 0.5),
                tags=m.get("tags", ""),
            )
        logger.info(f"[SemanticSearch] rebuilt index with {len(memories)} memories.")

    # ------------------------------------------------------------------
    # Search
    # ------------------------------------------------------------------

    def search(
        self,
        query: str,
        limit: int = 5,
        min_score: float = 0.0,
        embedding: Optional[List[float]] = None,  # reserved
    ) -> List[Dict[str, Any]]:
        """
        Return top-`limit` memories ranked by TF-IDF score × importance.

        Returns list of dicts:  {id, title, text, category, score, importance}
        """
        query_tokens = _tokenize(query)
        if not query_tokens:
            return []

        # Candidate docs: union of docs containing any query token
        candidate_ids: set = set()
        for tok in query_tokens:
            candidate_ids |= self._inv.get(tok, set())

        if not candidate_ids:
            return []

        # IDF per query token (log-scaled; corpus = all indexed docs)
        N = max(len(self._index), 1)
        idf: Dict[str, float] = {}
        for tok in query_tokens:
            df = len(self._inv.get(tok, set()))
            idf[tok] = math.log(N / (df + 1)) + 1.0

        scores: List[tuple] = []
        for doc_id in candidate_ids:
            entry = self._index[doc_id]
            tf_map = entry["tf"]
            # Cosine similarity proxy: sum(tf × idf) for each matching token
            raw_score = sum(tf_map.get(tok, 0.0) * idf.get(tok, 0.0) for tok in query_tokens)
            # Boost by importance_score
            boosted = raw_score * (0.5 + 0.5 * entry["importance"])
            if boosted >= min_score:
                scores.append((doc_id, boosted))

        scores.sort(key=lambda x: x[1], reverse=True)

        results = []
        for doc_id, score in scores[:limit]:
            entry = self._index[doc_id]
            results.append({
                "id": doc_id,
                "title": entry["title"],
                "text": entry["text"],
                "category": entry["category"],
                "importance": entry["importance"],
                "score": round(score, 4),
            })

        logger.debug(f"[SemanticSearch] query='{query}' → {len(results)} results.")
        return results

    def size(self) -> int:
        return len(self._index)


# Module-level singleton
semantic_search = SemanticSearch()
