from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

# Configure SQLite specific arguments
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

# Initialize SQLalchemy Engine
engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True
)

# Declare session manager local factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Declare declarative base mapping class
Base = declarative_base()

def get_db():
    """
    FastAPI dependency that yields a database session lifecycle.
    Closes database connection pool bindings once scope exits.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
