import time
from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from loguru import logger

from app.core.config import settings
from app.core.logging import setup_logging
from app.core.database import Base, engine
import os
import sys

# Windows asyncio ProactorEventLoop ConnectionResetError workaround
if sys.platform == "win32":
    import asyncio
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from app.routers import health, chat, voice, memory, tasks, reminders, websocket, profile, history, automation, wakeword, advanced_ai, live_info
from app.services.scheduler import scheduler_service
from app.services.wake_word_service import wakeword_service




# 1. Initialize Loguru Telemetry Configs
setup_logging()

# 2. Automatically build SQLite DB tables if not present on launch
try:
    logger.info("Initializing SQLite database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database initialized successfully.")
    
    # Run auto-seeding
    from app.core.seed import seed_db
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        seed_db(db)
    finally:
        db.close()
except Exception as err:
    logger.critical(f"Critical error initializing SQLite database: {err}")

# 3. Create FastAPI instance
app = FastAPI(
    title=settings.APP_NAME,
    description="Futuristic personal AI desktop OS backend foundation",
    version="1.0.0",
    debug=settings.DEBUG
)

# 4. CORS Telemetry Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from collections import defaultdict
from fastapi.responses import JSONResponse

# Simple in-memory rate limiting dictionary
rate_limit_cache = defaultdict(list)
RATE_LIMIT_MAX = 200  # requests per minute
RATE_LIMIT_WINDOW = 60  # seconds

@app.middleware("http")
async def security_middleware(request: Request, call_next):
    # 1. Rate Limiting
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    rate_limit_cache[client_ip] = [t for t in rate_limit_cache[client_ip] if now - t < RATE_LIMIT_WINDOW]
    
    if len(rate_limit_cache[client_ip]) >= RATE_LIMIT_MAX:
        return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded"})
    rate_limit_cache[client_ip].append(now)

    # 2. API Token Authentication
    # Allow OPTIONS for CORS preflight, and skip auth for health checks and websockets
    if request.method != "OPTIONS" and not (request.url.path.startswith("/health") or request.url.path.startswith("/ws")):
        token = request.headers.get("X-TARA-TOKEN")
        if not token or token != settings.API_TOKEN:
            return JSONResponse(status_code=401, content={"detail": "Unauthorized: Invalid or missing API token"})
            
    return await call_next(request)

# 5. Global Request Logging Middleware
@app.middleware("http")
async def log_requests_middleware(request: Request, call_next):
    start_time = time.time()
    request_id = f"req-{hash(start_time) % 100000}"
    
    logger.info(f"[{request_id}] Incoming request: {request.method} {request.url.path}")
    
    # Process request
    try:
        response: Response = await call_next(request)
        process_time = (time.time() - start_time) * 1000
        
        # Log request metrics directly into requests.log via filter tag
        log_msg = f"Request: {request.method} {request.url.path} | Status: {response.status_code} | ProcessTime: {process_time:.2f}ms"
        logger.bind(http_request=True).info(log_msg)
        
        return response
    except Exception as exc:
        process_time = (time.time() - start_time) * 1000
        logger.bind(http_request=True).error(
            f"Request failed: {request.method} {request.url.path} | Exception: {str(exc)} | ProcessTime: {process_time:.2f}ms"
        )
        raise exc

# 6. Centralized Exception Handlers
@app.exception_handler(StarletteHTTPException)
def http_exception_handler(request: Request, exc: StarletteHTTPException):
    logger.error(f"HTTPException: status_code={exc.status_code} detail={exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": "HTTP_EXCEPTION", "detail": exc.detail}
    )

@app.exception_handler(RequestValidationError)
def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.error(f"ValidationException: error_details={exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": "VALIDATION_FAILED", "detail": exc.errors()}
    )

@app.exception_handler(Exception)
def generic_exception_handler(request: Request, exc: Exception):
    logger.exception(f"UnhandledException caught on endpoint: {exc}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"error": "INTERNAL_SERVER_ERROR", "detail": "An unexpected system error occurred."}
    )

# 7. Wire Sub-routers
app.include_router(health.router)
app.include_router(chat.router)
app.include_router(voice.router)
app.include_router(memory.router)
app.include_router(tasks.router)
app.include_router(reminders.router)
app.include_router(websocket.router)
app.include_router(profile.router)
app.include_router(history.router)
app.include_router(automation.router)
app.include_router(wakeword.router)
app.include_router(advanced_ai.router)
app.include_router(live_info.router)


@app.on_event("startup")
def startup_event():
    scheduler_service.start()
    wakeword_service.start()

@app.on_event("shutdown")
def shutdown_event():
    scheduler_service.stop()
    wakeword_service.stop()


from fastapi.staticfiles import StaticFiles

# Mount static files (e.g., audio files)
app.mount("/static", StaticFiles(directory="static"), name="static")

