# TARA AI Assistant - Backend Foundation

This is the production-ready backend foundation for TARA (Total Autonomous Responsive Assistant).

## LLM Engine

TARA uses **Qwen3 8B** via Ollama as its primary language model.

```
OLLAMA_MODEL=qwen3:8b
```

Install the model before starting:
```bash
ollama pull qwen3:8b
```

## Project Structure

```text
backend/
├── app/
│   ├── main.py              # Application entry and middleware
│   ├── core/                # Core configurations, database, and dependencies
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── dependencies.py
│   │   └── logging.py
│   ├── models/              # SQLAlchemy database models
│   ├── schemas/             # Pydantic validation schemas
│   ├── repositories/        # Repository pattern CRUD adapters
│   ├── services/            # Service logic layers
│   ├── routers/             # FastAPI HTTP and WebSocket routers
│   └── logs/                # Application telemetry files split logs
├── tests/                   # Pytest test cases
├── requirements.txt         # Package requirements
├── .env                     # Configuration credentials
└── README.md
```

## Local Startup Instructions

1. **Pull Qwen3 8B via Ollama**:
   ```bash
   ollama pull qwen3:8b
   ```

2. **Create and activate a virtual environment**:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the FastAPI dev server**:
   ```bash
   uvicorn app.main:app --reload
   ```

5. **Verify Health endpoint**:
   Open [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

   Expected response:
   ```json
   {
     "status": "healthy",
     "database": "connected",
     "companion": "TARA OS Online",
     "llm_model": "qwen3:8b",
     "llm_host": "http://localhost:11434"
   }
   ```
