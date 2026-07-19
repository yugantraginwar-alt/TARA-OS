import os
from pathlib import Path
from dotenv import load_dotenv

# Resolve absolute path to .env file relative to config.py
env_path = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=env_path)

class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "TARA_OS")
    DEBUG: bool = os.getenv("DEBUG", "true").lower() == "true"
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    
    # Security Settings
    API_TOKEN: str = os.getenv("API_TOKEN", "tara-local-dev-token")
    CORS_ORIGINS: list = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    
    # Database Setup
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./tara.db")
    
    # Speech Recognition & Synthesis Sockets
    WHISPER_URL: str = os.getenv("WHISPER_URL", "http://localhost:8090")
    PIPER_URL: str = os.getenv("PIPER_URL", "http://localhost:8080")
    
    # Large Language Model Sockets
    OLLAMA_HOST: str = os.getenv("OLLAMA_HOST", "http://localhost:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "llama3.2:latest")
    OLLAMA_TEMPERATURE: float = float(os.getenv("OLLAMA_TEMPERATURE", "0.7"))
    OLLAMA_TOP_P: float = float(os.getenv("OLLAMA_TOP_P", "0.9"))
    OLLAMA_TOP_K: int = int(os.getenv("OLLAMA_TOP_K", "40"))
    OLLAMA_MAX_TOKENS: int = int(os.getenv("OLLAMA_MAX_TOKENS", "2048"))
    OLLAMA_CONTEXT_WINDOW: int = int(os.getenv("OLLAMA_CONTEXT_WINDOW", "8192"))
    OLLAMA_TIMEOUT: float = float(os.getenv("OLLAMA_TIMEOUT", "120.0"))


settings = Settings()
