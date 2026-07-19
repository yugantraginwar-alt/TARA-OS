from abc import ABC, abstractmethod
from typing import Any


class BaseProvider(ABC):
    """Abstract base class for all speech providers (STT/TTS)."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Human readable provider name."""
        raise NotImplementedError

    @abstractmethod
    async def initialize(self) -> None:
        """Perform any async initialization required for the provider."""
        raise NotImplementedError

    @abstractmethod
    async def shutdown(self) -> None:
        """Clean up resources when provider is no longer needed."""
        raise NotImplementedError

    @abstractmethod
    async def process(self, *args: Any, **kwargs: Any) -> Any:
        """Generic entry point used by the engine for provider‑specific actions.
        Concrete providers will define their own signatures via ``*args``/``**kwargs``.
        """
        raise NotImplementedError
