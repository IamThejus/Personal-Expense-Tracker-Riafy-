"""FastAPI application for the Personal Expense Tracker.

Provides REST endpoints for managing expenses plus a monthly summary,
and serves a single-page frontend rendered with Jinja2.
"""

from datetime import date, datetime
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from sqlalchemy import func
from sqlalchemy.orm import Session

import models
import schemas
from database import Base, engine, get_db

# Create database tables automatically if they do not exist.
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Personal Expense Tracker")

# Static files (CSS / JS) and Jinja2 templates.
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# Valid categories, kept in sync with the schema enum.
CATEGORIES = [c.value for c in schemas.Category]


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return a clean, readable message for validation errors."""
    messages = []
    for err in exc.errors():
        loc = err.get("loc", [])
        field = loc[-1] if loc else "field"
        messages.append(f"{field}: {err.get('msg', 'invalid value')}")
    return JSONResponse(status_code=422, content={"detail": "; ".join(messages)})


# --------------------------------------------------------------------------- #
# Frontend
# --------------------------------------------------------------------------- #
@app.get("/")
def index(request: Request):
    """Serve the single-page frontend."""
    return templates.TemplateResponse(
        request, "index.html", {"categories": CATEGORIES}
    )


# --------------------------------------------------------------------------- #
# REST API
# --------------------------------------------------------------------------- #
@app.get("/expenses", response_model=list[schemas.ExpenseOut])
def list_expenses(
    category: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Return all expenses, optionally filtered, sorted by newest date first."""
    if from_date and to_date and from_date > to_date:
        raise HTTPException(
            status_code=400, detail="From date cannot be greater than To date"
        )

    query = db.query(models.Expense)

    if category:
        if category not in CATEGORIES:
            raise HTTPException(status_code=400, detail="Invalid category")
        query = query.filter(models.Expense.category == category)
    if from_date:
        query = query.filter(models.Expense.date >= from_date)
    if to_date:
        query = query.filter(models.Expense.date <= to_date)
    if search:
        query = query.filter(models.Expense.title.ilike(f"%{search.strip()}%"))

    return query.order_by(models.Expense.date.desc(), models.Expense.id.desc()).all()


@app.post("/expenses", response_model=schemas.ExpenseOut, status_code=201)
def create_expense(expense: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    """Create a new expense."""
    db_expense = models.Expense(
        title=expense.title,
        amount=expense.amount,
        category=expense.category.value,
        date=expense.date,
        note=expense.note,
    )
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    return db_expense


@app.put("/expenses/{expense_id}", response_model=schemas.ExpenseOut)
def update_expense(
    expense_id: int,
    expense: schemas.ExpenseUpdate,
    db: Session = Depends(get_db),
):
    """Update an existing expense."""
    db_expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if db_expense is None:
        raise HTTPException(status_code=404, detail="Expense not found")

    db_expense.title = expense.title
    db_expense.amount = expense.amount
    db_expense.category = expense.category.value
    db_expense.date = expense.date
    db_expense.note = expense.note

    db.commit()
    db.refresh(db_expense)
    return db_expense


@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    """Delete an expense."""
    db_expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if db_expense is None:
        raise HTTPException(status_code=404, detail="Expense not found")

    db.delete(db_expense)
    db.commit()
    return {"detail": "Expense deleted"}


@app.get("/summary", response_model=schemas.Summary)
def summary(month: Optional[str] = None, db: Session = Depends(get_db)):
    """Return the total spent and category breakdown for a given month.

    ``month`` is an optional ``YYYY-MM`` string; if omitted, the current
    calendar month is used.
    """
    if month:
        try:
            parsed = datetime.strptime(month, "%Y-%m")
        except ValueError:
            raise HTTPException(
                status_code=400, detail="Invalid month format. Use YYYY-MM."
            )
        start = date(parsed.year, parsed.month, 1)
    else:
        start = date.today().replace(day=1)

    # First day of next month.
    if start.month == 12:
        end = start.replace(year=start.year + 1, month=1)
    else:
        end = start.replace(month=start.month + 1)

    rows = (
        db.query(models.Expense.category, func.sum(models.Expense.amount))
        .filter(models.Expense.date >= start, models.Expense.date < end)
        .group_by(models.Expense.category)
        .all()
    )

    breakdown = {category: 0.0 for category in CATEGORIES}
    total = 0.0
    for category, amount in rows:
        breakdown[category] = round(amount or 0.0, 2)
        total += amount or 0.0

    return schemas.Summary(
        month=start.strftime("%B %Y"),
        total=round(total, 2),
        breakdown=breakdown,
    )
