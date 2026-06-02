"""SQLAlchemy ORM models."""

from sqlalchemy import Column, Integer, String, Float, Date

from database import Base


class Expense(Base):
    """A single expense record."""

    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    note = Column(String, nullable=True)
