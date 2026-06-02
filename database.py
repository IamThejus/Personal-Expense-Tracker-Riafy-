"""Database configuration and session management.

Sets up the SQLAlchemy engine, session factory, and declarative base.
The SQLite database file (expenses.db) is created automatically on first run.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# SQLite database stored alongside the application code.
SQLALCHEMY_DATABASE_URL = "sqlite:///./expenses.db"

# check_same_thread=False is required for SQLite when used with FastAPI,
# since requests may be handled across different threads.
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
)

# Each instance of SessionLocal is a database session.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for all ORM models.
Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a database session and closes it after use."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
