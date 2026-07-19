import sys
from pathlib import Path
from loguru import logger
from app.core.config import settings

# Create logs directory
LOGS_DIR = Path(__file__).resolve().parents[1] / "logs"
LOGS_DIR.mkdir(exist_ok=True)

# Define physical log file paths
APP_LOG = LOGS_DIR / "app.log"
ERROR_LOG = LOGS_DIR / "error.log"
REQUESTS_LOG = LOGS_DIR / "requests.log"

def setup_logging():
    # Remove default loguru handler
    logger.remove()

    # 1. Console Logger (Structured & Colored)
    logger.add(
        sys.stdout,
        format="<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
        level=settings.LOG_LEVEL,
        colorize=True
    )

    # 2. General Application Log File
    logger.add(
        APP_LOG,
        format="{time:YYYY-MM-DD HH:mm:ss.SSS} | {level: <8} | {name}:{function}:{line} - {message}",
        level="INFO",
        rotation="10 MB",
        retention="14 days",
        compression="zip",
        filter=lambda record: "http_request" not in record["extra"]
    )

    # 3. Dedicated Error Log File
    logger.add(
        ERROR_LOG,
        format="{time:YYYY-MM-DD HH:mm:ss.SSS} | {level: <8} | {name}:{function}:{line} - {message}\n{exception}",
        level="ERROR",
        rotation="5 MB",
        retention="30 days",
        compression="zip"
    )

    # 4. HTTP Request-Response Log File
    logger.add(
        REQUESTS_LOG,
        format="{time:YYYY-MM-DD HH:mm:ss.SSS} | {message}",
        level="INFO",
        rotation="10 MB",
        retention="7 days",
        compression="zip",
        filter=lambda record: "http_request" in record["extra"]
    )

    logger.info("Loguru telemetry system configured successfully.")
