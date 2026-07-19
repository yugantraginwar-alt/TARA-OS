import json
import httpx
import subprocess
import asyncio
import platform
from typing import AsyncIterator, List, Dict, Any, Optional
from loguru import logger
from app.core.config import settings
from app.llm.base import BaseLLM
class OllamaProvider(BaseLLM):
    """
    Ollama LLM Provider implementation.
    Handles dynamic model switches, connection status checks, and local model fallbacks.
    """
    def __init__(self):
        self.host = settings.OLLAMA_HOST.rstrip("/")
        self.timeout = httpx.Timeout(settings.OLLAMA_TIMEOUT, connect=5.0)
        self._process = None
        logger.info(f"Ollama provider initialized. Host: {self.host}")
        try:
            asyncio.create_task(self.monitor_and_launch())
        except RuntimeError:
            pass  # No running event loop (e.g. sync tests context)

    async def monitor_and_launch(self):
        """Periodically check status and launch local Ollama if offline."""
        while True:
            online = await self.check_status()
            if not online:
                logger.warning("Ollama server is offline. Attempting auto-launch daemon...")
                try:
                    if platform.system() == "Windows":
                        self._process = subprocess.Popen(
                            ["ollama", "serve"],
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                            creationflags=subprocess.CREATE_NO_WINDOW
                        )
                    else:
                        self._process = subprocess.Popen(
                            ["ollama", "serve"],
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL
                        )
                    logger.info("Ollama server process spawned.")
                except Exception as e:
                    logger.error(f"Failed to auto-launch local Ollama process: {e}")
            await asyncio.sleep(15)

    async def check_status(self) -> bool:
        """
        Verifies if the Ollama endpoint is online.
        """
        url = f"{self.host}/"
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                response = await client.get(url)
                return response.status_code == 200 or response.text.strip() == "Ollama is running"
        except Exception:
            return False

    async def get_available_models(self) -> List[str]:
        """
        Lists available models.
        """
        return [settings.OLLAMA_MODEL]

    async def generate(
        self, 
        messages: List[Dict[str, str]], 
        options: Optional[Dict[str, Any]] = None
    ) -> str:
        model = settings.OLLAMA_MODEL
        url = f"{self.host}/api/chat"
        
        # Build parameters options dictionary
        llm_options = {
            "temperature": settings.OLLAMA_TEMPERATURE,
            "top_p": settings.OLLAMA_TOP_P,
            "top_k": settings.OLLAMA_TOP_K,
            "num_predict": settings.OLLAMA_MAX_TOKENS,
            "num_ctx": settings.OLLAMA_CONTEXT_WINDOW
        }
        if options:
            llm_options.update(options)

        payload = {
            "model": model,
            "messages": messages,
            "stream": False,
            "options": llm_options
        }

        logger.info(f"Ollama raw request payload: {json.dumps(payload)}")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(url, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    raw_response_text = data.get("message", {}).get("content", "").strip()
                    logger.info(f"Ollama raw response received: {raw_response_text}")
                    return raw_response_text
                else:
                    raise Exception(f"Ollama server returned status: {response.status_code} - {response.text}")
        except Exception as err:
            logger.error(f"Ollama chat error: {err}")
            raise err

    async def generate_stream(
        self, 
        messages: List[Dict[str, str]], 
        options: Optional[Dict[str, Any]] = None
    ) -> AsyncIterator[str]:
        model = settings.OLLAMA_MODEL
        url = f"{self.host}/api/chat"

        llm_options = {
            "temperature": settings.OLLAMA_TEMPERATURE,
            "top_p": settings.OLLAMA_TOP_P,
            "top_k": settings.OLLAMA_TOP_K,
            "num_predict": settings.OLLAMA_MAX_TOKENS,
            "num_ctx": settings.OLLAMA_CONTEXT_WINDOW
        }
        if options:
            llm_options.update(options)

        payload = {
            "model": model,
            "messages": messages,
            "stream": True,
            "options": llm_options
        }

        logger.info(f"Ollama streaming chat request. Model: {model} | Messages: {len(messages)}")
        
        async def stream_generator() -> AsyncIterator[str]:
            try:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    async with client.stream("POST", url, json=payload) as response:
                        if response.status_code != 200:
                            yield f"Error: Ollama returned status {response.status_code}"
                            return
                            
                        async for line in response.aiter_lines():
                            if line:
                                try:
                                    chunk = json.loads(line)
                                    token = chunk.get("message", {}).get("content", "")
                                    if token:
                                        yield token
                                except json.JSONDecodeError:
                                    continue
            except Exception as err:
                logger.error(f"Streaming token failure: {err}")
                yield f"Error: Connection timeout or exception - {str(err)}"

        return stream_generator()
