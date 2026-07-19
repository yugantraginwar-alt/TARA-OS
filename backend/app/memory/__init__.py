"""
Memory Engine — Short-Term Conversation Buffer.
Maintains a per-conversation sliding window of the last N messages in memory.
No DB persistence: lives for the duration of the server process.
"""
from collections import deque
from typing import List, Dict, Any
from loguru import logger


class ShortTermBuffer:
    """
    In-process sliding window buffer for conversation context.

    Each conversation gets its own deque capped at `max_size` messages.
    The buffer feeds recent context to the LLM without hitting the DB on
    every turn.
    """

    def __init__(self, max_size: int = 50) -> None:
        self._max_size = max_size
        # Mapping: conversation_id → deque of message dicts
        self._buffers: Dict[str, deque] = {}

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def push(self, conversation_id: str, sender: str, text: str) -> None:
        """Append a message to the buffer for the given conversation."""
        if conversation_id not in self._buffers:
            self._buffers[conversation_id] = deque(maxlen=self._max_size)
        self._buffers[conversation_id].append({
            "role": "user" if sender == "user" else "assistant",
            "content": text,
        })
        logger.debug(
            f"[ShortTermBuffer] pushed '{sender}' msg to '{conversation_id}'. "
            f"Buffer size: {len(self._buffers[conversation_id])}"
        )

    def get_context(self, conversation_id: str, n: int = 20) -> List[Dict[str, Any]]:
        """Return the last `n` messages for the given conversation."""
        buf = self._buffers.get(conversation_id, deque())
        messages = list(buf)
        return messages[-n:]

    def clear(self, conversation_id: str) -> None:
        """Safely reset a conversation buffer."""
        if conversation_id in self._buffers:
            del self._buffers[conversation_id]
            logger.info(f"[ShortTermBuffer] cleared buffer for '{conversation_id}'.")

    def clear_all(self) -> None:
        """Wipe all buffers (e.g. on server restart seed)."""
        self._buffers.clear()
        logger.info("[ShortTermBuffer] all buffers cleared.")

    def size(self, conversation_id: str) -> int:
        return len(self._buffers.get(conversation_id, []))


# Module-level singleton
short_term_buffer = ShortTermBuffer(max_size=50)

