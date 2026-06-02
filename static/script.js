/* ------------------------------------------------------------------ */
/* Personal Expense Tracker - frontend logic (vanilla JS)             */
/* Nothing OS edition. API / business logic unchanged from original.  */
/* ------------------------------------------------------------------ */

"use strict";

// --- Element references ------------------------------------------------ //
const form = document.getElementById("expense-form");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");

const idInput = document.getElementById("expense-id");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const noteInput = document.getElementById("note");

const filterForm = document.getElementById("filter-form");
const filterCategory = document.getElementById("filter-category");
const filterFrom = document.getElementById("filter-from");
const filterTo = document.getElementById("filter-to");
const filterSearch = document.getElementById("filter-search");
const clearFiltersBtn = document.getElementById("clear-filters");

const tableBody = document.getElementById("expenses-body");
const emptyState = document.getElementById("empty-state");
const messageBox = document.getElementById("message");
const tableCount = document.getElementById("table-count");

// Dashboard stat cards
const statTotal = document.getElementById("stat-total");
const statCount = document.getElementById("stat-count");
const statTop = document.getElementById("stat-top");
const statTopSub = document.getElementById("stat-top-sub");
const statAvg = document.getElementById("stat-avg");

// Monthly breakdown
const summaryTotalLabel = document.getElementById("summary-total-label");
const summaryTotal = document.getElementById("summary-total");
const summaryBreakdown = document.getElementById("summary-breakdown");
const monthPicker = document.getElementById("summary-month-picker");

const todayDate = document.getElementById("today-date");

// --- Helpers ----------------------------------------------------------- //
function todayISO() {
    return new Date().toISOString().slice(0, 10);
}

function formatMoney(value) {
    // Indian grouping, no decimals when whole, for a clean dashboard look.
    const num = Number(value) || 0;
    const opts = Number.isInteger(num)
        ? { maximumFractionDigits: 0 }
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return "₹" + num.toLocaleString("en-IN", opts);
}

function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

let messageTimer = null;
function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = "message show " + type;
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
        messageBox.className = "message";
    }, 4000);
}

async function parseError(response) {
    try {
        const data = await response.json();
        if (data && data.detail) {
            return typeof data.detail === "string"
                ? data.detail
                : JSON.stringify(data.detail);
        }
    } catch (e) {
        /* ignore */
    }
    return "Something went wrong. Please try again.";
}

// --- Load + render expenses ------------------------------------------- //
async function loadExpenses() {
    const params = new URLSearchParams();
    if (filterCategory.value) params.append("category", filterCategory.value);
    if (filterFrom.value) params.append("from_date", filterFrom.value);
    if (filterTo.value) params.append("to_date", filterTo.value);
    if (filterSearch.value.trim()) params.append("search", filterSearch.value.trim());

    try {
        const response = await fetch("/expenses?" + params.toString());
        if (!response.ok) {
            showMessage(await parseError(response), "error");
            return;
        }
        const expenses = await response.json();
        renderExpenses(expenses);
        renderDashboard(expenses);
    } catch (e) {
        showMessage("Unable to load expenses. Is the server running?", "error");
    }
}

function renderExpenses(expenses) {
    tableBody.innerHTML = "";

    if (tableCount) {
        tableCount.textContent =
            expenses.length + (expenses.length === 1 ? " record" : " records");
    }

    if (!expenses.length) {
        emptyState.classList.remove("hidden");
        return;
    }
    emptyState.classList.add("hidden");

    for (const exp of expenses) {
        const row = document.createElement("tr");
        const note = escapeHtml(exp.note);
        // data-label attributes drive the mobile card layout via CSS.
        row.innerHTML = `
            <td data-label="Title" class="title-cell">${escapeHtml(exp.title)}</td>
            <td data-label="Amount" class="amount-cell">${formatMoney(exp.amount)}</td>
            <td data-label="Category"><span class="category-badge">${escapeHtml(exp.category)}</span></td>
            <td data-label="Date">${escapeHtml(exp.date)}</td>
            <td data-label="Note">${note || "<span class='note-muted'>—</span>"}</td>
            <td data-label="Actions" class="actions-cell">
                <button class="btn btn-sm btn-secondary" data-action="edit" data-id="${exp.id}">Edit</button>
                <button class="btn btn-sm btn-danger" data-action="delete" data-id="${exp.id}">Delete</button>
            </td>
        `;
        // Store the full record for editing without another request.
        row.querySelector('[data-action="edit"]')._expense = exp;
        tableBody.appendChild(row);
    }
}

// --- Dashboard stat cards (derived from the current view) -------------- //
function renderDashboard(expenses) {
    const count = expenses.length;
    const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const average = count ? total / count : 0;

    // Top category by spend within the current view.
    const byCategory = {};
    for (const e of expenses) {
        byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount || 0);
    }
    let topCategory = null;
    let topAmount = 0;
    for (const [cat, amt] of Object.entries(byCategory)) {
        if (amt > topAmount) {
            topAmount = amt;
            topCategory = cat;
        }
    }

    statTotal.textContent = formatMoney(total);
    statCount.textContent = count;
    statAvg.textContent = formatMoney(average);

    if (topCategory) {
        statTop.textContent = topCategory;
        statTopSub.textContent = formatMoney(topAmount) + " spent";
    } else {
        statTop.textContent = "—";
        statTopSub.textContent = "No data";
    }
}

// --- Monthly breakdown (progress bars) -------------------------------- //
async function loadSummary() {
    try {
        // Selected month (YYYY-MM); empty falls back to current month on the server.
        const month = monthPicker && monthPicker.value ? monthPicker.value : "";
        const url = month ? "/summary?month=" + encodeURIComponent(month) : "/summary";
        const response = await fetch(url);
        if (!response.ok) return;
        const data = await response.json();

        summaryTotalLabel.textContent = "Total spent · " + data.month;
        summaryTotal.textContent = formatMoney(data.total);

        const entries = Object.entries(data.breakdown);
        const max = Math.max(1, ...entries.map(([, amt]) => Number(amt) || 0));

        summaryBreakdown.innerHTML = "";
        for (const [category, amount] of entries) {
            const amt = Number(amount) || 0;
            const pct = Math.round((amt / max) * 100);
            const row = document.createElement("div");
            row.className = "bar-row" + (amt === 0 ? " bar-empty" : "");
            row.innerHTML = `
                <div class="bar-head">
                    <span class="bar-label">${escapeHtml(category)}</span>
                    <span class="bar-value">${formatMoney(amt)}</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${amt === 0 ? 0 : Math.max(pct, 4)}%"></div></div>
            `;
            summaryBreakdown.appendChild(row);
        }
    } catch (e) {
        /* summary is non-critical; ignore */
    }
}

function refresh() {
    loadExpenses();
    loadSummary();
}

// --- Add / Edit form --------------------------------------------------- //
function resetForm() {
    form.reset();
    idInput.value = "";
    dateInput.value = todayISO();
    formTitle.textContent = "Add Expense";
    submitBtn.textContent = "Add Expense";
    cancelBtn.classList.add("hidden");
}

function startEdit(exp) {
    idInput.value = exp.id;
    titleInput.value = exp.title;
    amountInput.value = exp.amount;
    categoryInput.value = exp.category;
    dateInput.value = exp.date;
    noteInput.value = exp.note || "";

    formTitle.textContent = "Edit Expense";
    submitBtn.textContent = "Update Expense";
    cancelBtn.classList.remove("hidden");

    form.scrollIntoView({ behavior: "smooth", block: "center" });
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Client-side validation mirrors the backend rules.
    const title = titleInput.value.trim();
    const amount = parseFloat(amountInput.value);

    if (!title) {
        showMessage("Title cannot be empty.", "error");
        return;
    }
    if (isNaN(amount) || amount <= 0) {
        showMessage("Amount must be greater than zero.", "error");
        return;
    }
    if (!dateInput.value) {
        showMessage("Please select a valid date.", "error");
        return;
    }

    const payload = {
        title: title,
        amount: amount,
        category: categoryInput.value,
        date: dateInput.value,
        note: noteInput.value.trim() || null,
    };

    const id = idInput.value;
    const url = id ? `/expenses/${id}` : "/expenses";
    const method = id ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            showMessage(await parseError(response), "error");
            return;
        }

        showMessage(id ? "Expense updated successfully." : "Expense added successfully.", "success");
        resetForm();
        refresh();
    } catch (e) {
        showMessage("Unable to save expense. Please try again.", "error");
    }
});

cancelBtn.addEventListener("click", resetForm);

// --- Table actions (event delegation) ---------------------------------- //
tableBody.addEventListener("click", async (e) => {
    const button = e.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "edit") {
        startEdit(button._expense);
    } else if (action === "delete") {
        if (!confirm("Are you sure you want to delete this expense?")) return;

        try {
            const response = await fetch(`/expenses/${id}`, { method: "DELETE" });
            if (!response.ok) {
                showMessage(await parseError(response), "error");
                return;
            }
            showMessage("Expense deleted successfully.", "success");
            // If we were editing this expense, reset the form.
            if (idInput.value === String(id)) resetForm();
            refresh();
        } catch (e) {
            showMessage("Unable to delete expense. Please try again.", "error");
        }
    }
});

// --- Filters ----------------------------------------------------------- //
filterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (filterFrom.value && filterTo.value && filterFrom.value > filterTo.value) {
        showMessage("From date cannot be greater than To date.", "error");
        return;
    }
    loadExpenses();
});

clearFiltersBtn.addEventListener("click", () => {
    filterForm.reset();
    loadExpenses();
});

// --- Init -------------------------------------------------------------- //
if (todayDate) {
    todayDate.textContent = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

// Default the breakdown to the current month and reload it on change.
if (monthPicker) {
    monthPicker.value = todayISO().slice(0, 7);
    monthPicker.addEventListener("change", loadSummary);
}

resetForm();
refresh();
