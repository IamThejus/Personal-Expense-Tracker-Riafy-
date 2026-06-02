"""Pydantic schemas for request validation and response serialization."""

from datetime import date as date_type
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class Category(str, Enum):
    """Allowed expense categories."""

    FOOD = "Food"
    TRANSPORT = "Transport"
    SHOPPING = "Shopping"
    BILLS = "Bills"
    ENTERTAINMENT = "Entertainment"
    OTHER = "Other"


class ExpenseBase(BaseModel):
    """Shared fields for creating and updating an expense."""

    title: str
    amount: float
    category: Category
    date: date_type
    note: Optional[str] = None

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, value: str) -> str:
        if value is None or not value.strip():
            raise ValueError("Title cannot be empty")
        return value.strip()

    @field_validator("amount")
    @classmethod
    def amount_positive(cls, value: float) -> float:
        if value is None or value <= 0:
            raise ValueError("Amount must be greater than zero")
        return value

    @field_validator("note")
    @classmethod
    def normalize_note(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = value.strip()
        return value or None


class ExpenseCreate(ExpenseBase):
    """Schema used when creating a new expense."""


class ExpenseUpdate(ExpenseBase):
    """Schema used when updating an existing expense."""


class ExpenseOut(ExpenseBase):
    """Schema returned to the client."""

    id: int

    model_config = ConfigDict(from_attributes=True)


class CategorySummary(BaseModel):
    """Total spent for a single category in the current month."""

    category: str
    total: float


class Summary(BaseModel):
    """Monthly summary response."""

    month: str
    total: float
    breakdown: dict[str, float]
