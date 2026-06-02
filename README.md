# Personal Expense Tracker

A simple, production-quality Personal Expense Tracker web application built with **FastAPI**, **SQLAlchemy**, and **SQLite** on the backend, and **HTML / CSS / Vanilla JavaScript** with **Jinja2** templates on the frontend.

No frontend frameworks (React, Vue, Angular) and no CSS frameworks (Tailwind, Bootstrap) are used.

---

## Overview

This application lets you track personal expenses. You can add, view, edit, delete, and filter expenses, and see a live monthly summary with a per-category breakdown. The summary and table update automatically whenever expenses change.

The interface follows a clean, monochrome **Nothing OS–inspired** design language: minimal, geometric, and dashboard-style.

---

## Screenshots

### Dashboard & Monthly Breakdown
Summary cards (total spending, expense count, top category, average expense), the add/edit form, and a per-category monthly breakdown with a month selector.

![Dashboard and Monthly Breakdown](screenshots/Monthly%20expenses.png)

### Filters & Expenses
Combinable filters (search, category, date range) above a premium expense table.

![Filters and Expenses](screenshots/Filters%20and%20Expenses.png)

---

## Features

- **Add Expense** — Title, Amount, Category, Date (defaults to today), and an optional Note.
- **View Expenses** — All expenses in a clean table, sorted by newest date first.
- **Edit Expense** — The add form is reused for editing.
- **Delete Expense** — With a confirmation prompt.
- **Filters** — Filter by category, date range (From / To), and title search. Filters combine.
- **Monthly Summary Dashboard** — Total plus a per-category breakdown for any selected month (defaults to the current month).
- **Validation** — Title required, amount must be positive, category must be valid, date required. Enforced on both the client and the server.
- **User feedback** — Success, error, and empty-state messages.
- **Responsive design** — Works on desktop and mobile.

---

## Folder Structure

```text
expense-tracker/
│
├── main.py            # FastAPI app + REST endpoints + frontend route
├── database.py        # SQLAlchemy engine, session, get_db dependency
├── models.py          # SQLAlchemy ORM models
├── schemas.py         # Pydantic schemas + validation
├── requirements.txt   # Python dependencies
├── README.md
│
├── templates/
│   └── index.html     # Jinja2 template (single page)
│
├── static/
│   ├── style.css      # Styles (Nothing OS inspired)
│   └── script.js      # Frontend logic
│
├── screenshots/       # UI screenshots used in this README
│   ├── Monthly expenses.png
│   └── Filters and Expenses.png
│
└── expenses.db        # SQLite database (created automatically on first run)
```

---

## API Endpoints

| Method | Path               | Description                                  |
| ------ | ------------------ | -------------------------------------------- |
| GET    | `/expenses`        | List expenses (supports filter query params) |
| POST   | `/expenses`        | Create an expense                            |
| PUT    | `/expenses/{id}`   | Update an expense                            |
| DELETE | `/expenses/{id}`   | Delete an expense                            |
| GET    | `/summary`         | Month total + category breakdown             |
| GET    | `/`                | Serves the web frontend                      |

**Filter query parameters for `GET /expenses`:** `category`, `from_date`, `to_date`, `search`.

**Query parameter for `GET /summary`:** optional `month` in `YYYY-MM` format (e.g. `/summary?month=2026-05`); defaults to the current month.

Interactive API docs are available at `/docs` (Swagger UI) once the server is running.

---

## Installation

Requires **Python 3.10+**.

```bash
# (optional) create and activate a virtual environment
python -m venv venv
# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

# install dependencies
pip install -r requirements.txt
```

---

## How to Run

```bash
uvicorn main:app --reload
```

Then open your browser at:

```text
http://127.0.0.1:8000
```

The SQLite database (`expenses.db`) and its table are created automatically on first run.

---

## Edge Cases Handled

- Empty database → friendly "No expenses yet" empty-state message.
- Invalid amount (zero / negative / non-numeric) → rejected with a clear error.
- Missing required fields → rejected with a clear error.
- Invalid or empty date → rejected.
- From date greater than To date → rejected on both client and server.
- Invalid category → rejected (server validates against the allowed list).
- Empty search/filter results → empty-state message shown.

---

## Architecture & Design Decisions

The stack is **deliberately simple** — FastAPI + SQLAlchemy + SQLite, with a server-rendered Jinja2 page and vanilla JavaScript. For a focused, time-boxed challenge, a well-built single-user Expense Tracker with full CRUD, combinable filters, and monthly summaries is the right scope: it keeps every moving part visible and reviewable, with no framework or infrastructure overhead getting in the way of the core functionality.

> The current implementation is intentionally single-user to prioritize core expense-tracking functionality. The schema can be extended with a `User` model and JWT authentication to support multi-user usage.

Concretely, multi-user support would mean adding a `User` model, a `user_id` foreign key on `Expense`, JWT-based auth on the API, and per-user scoping of every query — none of which changes the core expense logic already in place.

---

## Assumptions

- Single-user application; no authentication or user accounts are required.
- Currency is the Indian Rupee (₹). It is display-only and not stored per-record.
- The "monthly summary" refers to the current calendar month based on the server's local date.
- Dates are handled as plain calendar dates (no time component).
- A small set of fixed categories is sufficient (Food, Transport, Shopping, Bills, Entertainment, Other).

---

## Tradeoffs

- **SQLite** is used for zero-config simplicity. For higher concurrency or production scale, PostgreSQL would be preferable.
- **Single-page, server-rendered shell + fetch API**: keeps the frontend framework-free as required, at the cost of more manual DOM handling than a framework would need.
- **No database migrations** (tables are auto-created). Fine for this scope, but a tool like Alembic would be used for evolving schemas in a real product.
- **Validation duplicated** on client and server: the client copy improves UX; the server copy is the source of truth.
- **No pagination**: all matching expenses are returned. Acceptable for a personal tracker; would need pagination at scale.

---

## Future Improvements

- User authentication and multi-user support.
- Pagination and sorting controls on the table.
- Charts/graphs for spending trends over time.
- Budgets and overspending alerts per category.
- Export to CSV / Excel and import.
- Custom, user-defined categories and multi-currency support.
- Automated tests (pytest) and CI.
```
