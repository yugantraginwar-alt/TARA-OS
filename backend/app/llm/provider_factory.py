from app.llm.base import BaseLLM
from app.llm.ollama import OllamaProvider
from loguru import logger

class ProviderFactory:
    """
    Factory class that creates and maintains instances of LLM providers.
    Enables swapping provider backends (OpenAI, Gemini) in future phases.
    """
    def __init__(self):
        self._provider: BaseLLM = OllamaProvider()

    def get_provider(self) -> BaseLLM:
        """
        Returns the active LLM provider instance.
        """
        return self._provider

    def update_active_model(self, model_name: str):
        """
        Dynamically updates the active model name on the provider.
        """
        if hasattr(self._provider, 'active_model'):
            logger.info(f"Dynamically switching active model to: {model_name}")
            self._provider.active_model = model_name
        else:
            logger.warning("Active provider does not support dynamic model switching.")

provider_factory = ProviderFactory()
