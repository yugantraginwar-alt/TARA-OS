from abc import ABC, abstractmethod
from typing import AsyncIterator, List, Dict, Any, Optional

class BaseLLM(ABC):
    """
    Abstract Base LLM Provider.
    All future LLM adapters (OpenAI, Gemini, DeepSeek, Groq) must inherit from this.
    """
    
    @abstractmethod
    async def generate(
        self, 
        messages: List[Dict[str, str]], 
        options: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Generates a complete response block synchronously.
        """
        pass

    @abstractmethod
    async def generate_stream(
        self, 
        messages: List[Dict[str, str]], 
        options: Optional[Dict[str, Any]] = None
    ) -> AsyncIterator[str]:
        """
        Yields tokens dynamically for real-time text streaming.
        """
        pass

    @abstractmethod
    async def get_available_models(self) -> List[str]:
        """
        Lists available models from the provider.
        """
        pass

    @abstractmethod
    async def check_status(self) -> bool:
        """
        Checks if the LLM socket is online and accepting requests.
        """
        pass
