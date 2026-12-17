
// =====================================
// SPLITZ - SMART PG EXPENSE MANAGER
// =====================================

// DEFAULT DATA

const DEFAULT_USER = "Shiva";

let roommates = JSON.parse(localStorage.getItem("splitz_roommates")) || [
    { id: 1, name: DEFAULT_USER },
    { id: 2, name: "Rahul" },
    { id: 3, name: "Arjun" }
];

let expenses = JSON.parse(localStorage.getItem("splitz_expenses")) || [];
let bills = JSON.parse(localStorage.getItem("splitz_bills")) || [];
let rent = JSON.parse(localStorage.getItem("splitz_rent")) || null;

const currentUser = DEFAULT_USER;


// =====================================
// STORAGE
// =====================================

function saveData() {
    localStorage.setItem("splitz_roommates", JSON.stringify(roommates));
    localStorage.setItem("splitz_expenses", JSON.stringify(expenses));
    localStorage.setItem("splitz_bills", JSON.stringify(bills));
    localStorage.setItem("splitz_rent", JSON.stringify(rent));
}


// =====================================
// HELPER FUNCTIONS
// =====================================

function formatMoney(amount) {
    return "₹" + (amount / 100).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function toPaise(amount) {
    return Math.round(Number(amount) * 100);
}

function getDate(date) {
    if (!date) return "-";

    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getPersonName(id) {
    const person = roommates.find(r => r.id === id);
    return person ? person.name : "Removed roommate";
}

function getInitial(name) {
    return name.charAt(0).toUpperCase();
}

function getMonthKey(date) {
    return date.slice(0, 7);
}


// =====================================
// INITIALIZATION
// =====================================

function initializeApp() {
    document.getElementById("sidebarName").innerText = currentUser;
    document.getElementById("profileAvatar").innerText = getInitial(currentUser);

    document.getElementById("todayDate").innerText =
        new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    populatePayerDropdowns();
    displayRoommates();
    displaySplitParticipants();
    displayCustomSplitFields();
    refreshApp();
}


// =====================================
// PAYER DROPDOWNS
// =====================================

function populatePayerDropdowns() {
    const dropdowns = [
        document.getElementById("expensePayer"),
        document.getElementById("billPayer")
    ];

    dropdowns.forEach(dropdown => {
        const oldValue = dropdown.value;

        dropdown.innerHTML = roommates.map(person =>
            `<option value="${person.id}">${person.name}</option>`
        ).join("");

        if (roommates.some(person => String(person.id) === oldValue)) {
            dropdown.value = oldValue;
        }
    });
}


// =====================================
// ROOMMATE MANAGEMENT
// =====================================

document.getElementById("roommateForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const nameInput = document.getElementById("roommateName");
    const name = nameInput.value.trim();

    if (!name) return;

    const exists = roommates.some(person =>
        person.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("This roommate already exists.");
        return;
    }

    roommates.push({
        id: Date.now(),
        name: name
    });

    nameInput.value = "";

    saveData();
    populatePayerDropdowns();
    displayRoommates();
    displaySplitParticipants();
    displayCustomSplitFields();
    refreshApp();
});


function displayRoommates() {
    const container = document.getElementById("roommateList");

    container.innerHTML = roommates.map(person => `
        <div class="roommate-card">
            <div class="roommate-details">
                <div class="roommate-initial">
                    ${getInitial(person.name)}
                </div>
                <div class="data-info">
                    <strong>${person.name}</strong>
                    <small>${person.name === currentUser ? "You" : "PG Member"}</small>
                </div>
            </div>

            ${
                person.name === currentUser
                ? ""
                : `<button class="delete-btn" onclick="deleteRoommate(${person.id})">Remove</button>`
            }
        </div>
    `).join("");
}


function deleteRoommate(id) {
    const person = roommates.find(r => r.id === id);

    if (!person) return;

    const usedInExpense = expenses.some(expense =>
        expense.payerId === id ||
        expense.shares.some(share => share.personId === id)
    );

    if (usedInExpense) {
        alert("This roommate is already included in an expense. Keep them in the list to preserve your expense records.");
        return;
    }

    const confirmDelete = confirm(`Remove ${person.name}?`);

    if (!confirmDelete) return;

    roommates = roommates.filter(r => r.id !== id);

    saveData();
    populatePayerDropdowns();
    displayRoommates();
    displaySplitParticipants();
    displayCustomSplitFields();
    refreshApp();
}


// =====================================
// EXPENSE SPLIT PARTICIPANTS
// =====================================

function displaySplitParticipants() {
    const container = document.getElementById("splitParticipants");

    container.innerHTML = roommates.map(person => `
        <label class="participant">
            <input type="checkbox"
                   class="split-person"
                   value="${person.id}"
                   checked>
            ${person.name}
        </label>
    `).join("");
}


document.getElementById("selectAllBtn").addEventListener("click", function() {
    document.querySelectorAll(".split-person").forEach(box => {
        box.checked = true;
    });
});


// =====================================
// CUSTOM SPLIT
// =====================================

document.getElementById("splitType").addEventListener("change", function() {
    displayCustomSplitFields();
});


function displayCustomSplitFields() {
    const container = document.getElementById("customSplitFields");

    if (document.getElementById("splitType").value !== "custom") {
        container.innerHTML = "";
        return;
    }

    container.innerHTML = roommates.map(person => `
        <div class="custom-row">
            <label>${person.name}</label>
            <input type="number"
                   class="custom-share"
                   data-id="${person.id}"
                   min="0"
                   step="0.01"
                   placeholder="Amount in ₹">
        </div>
    `).join("");
}


// =====================================
// EQUAL SPLIT CALCULATION
// =====================================

function calculateEqualSplit(total, selectedPeople) {
    const count = selectedPeople.length;

    const baseAmount = Math.floor(total / count);
    const remainder = total % count;

    return selectedPeople.map((person, index) => ({
        personId: person.id,
        amount: baseAmount + (index < remainder ? 1 : 0)
    }));
}


// =====================================
// ADD EXPENSE
// =====================================

document.getElementById("expenseForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("expenseName").value.trim();
    const amount = toPaise(document.getElementById("expenseAmount").value);
    const category = document.getElementById("expenseCategory").value;
    const payerId = Number(document.getElementById("expensePayer").value);
    const splitType = document.getElementById("splitType").value;

    const selectedIds = Array.from(
        document.querySelectorAll(".split-person:checked")
    ).map(box => Number(box.value));

    const message = document.getElementById("expenseMessage");

    message.innerText = "";

    if (!name || amount <= 0) {
        message.innerText = "Enter a valid expense name and amount.";
        return;
    }

    if (selectedIds.length === 0) {
        message.innerText = "Select at least one roommate.";
        return;
    }

    const selectedPeople = roommates.filter(person =>
        selectedIds.includes(person.id)
    );

    let shares = [];

    if (splitType === "equal") {
        shares = calculateEqualSplit(amount, selectedPeople);
    } else {
        const inputs = document.querySelectorAll(".custom-share");

        shares = Array.from(inputs)
            .filter(input => selectedIds.includes(Number(input.dataset.id)))
            .map(input => ({
                personId: Number(input.dataset.id),
                amount: toPaise(input.value || 0)
            }));

        const totalShares = shares.reduce(
            (sum, share) => sum + share.amount, 0
        );

        if (shares.some(share => share.amount < 0) || totalShares !== amount) {
            message.innerText =
                `Custom shares must add up to ${formatMoney(amount)}.`;
            return;
        }
    }

    const expense = {
        id: Date.now(),
        name: name,
        amount: amount,
        category: category,
        payerId: payerId,
        shares: shares,
        date: new Date().toISOString().slice(0, 10)
    };

    expenses.push(expense);

    saveData();

    this.reset();

    document.getElementById("splitType").value = "equal";

    displaySplitParticipants();
    displayCustomSplitFields();

    message.style.color = "green";
    message.innerText = "Expense added successfully!";

    refreshApp();
});


// =====================================
// EXPENSE HISTORY
// =====================================

function displayExpenses() {
    const container = document.getElementById("expenseList");

    if (expenses.length === 0) {
        container.innerHTML = `<div class="empty-state">No expenses added yet.</div>`;
        return;
    }

    const sortedExpenses = [...expenses].sort((a, b) =>
        b.id - a.id
    );

    container.innerHTML = `
        <div class="data-list">
            ${sortedExpenses.map(expense => `
                <div class="data-row">
                    <div class="data-info">
                        <strong>${expense.name}</strong>
                        <small>
                            ${expense.category} · Paid by ${getPersonName(expense.payerId)}
                            · ${getDate(expense.date)}
                        </small>
                    </div>

                    <div class="data-actions">
                        <span class="amount">${formatMoney(expense.amount)}</span>
                        <button class="delete-btn"
                            onclick="deleteExpense(${expense.id})">
                            Delete
                        </button>
                    </div>
                </div>
            `).join("")}
        </div>
    `;
}


function deleteExpense(id) {
    if (!confirm("Delete this expense?")) return;

    const expense = expenses.find(item => item.id === id);

    expenses = expenses.filter(item => item.id !== id);

    // Also remove a linked shared bill, if any.
    if (expense && expense.billId) {
        bills = bills.filter(bill => bill.id !== expense.billId);
    }

    saveData();
    refreshApp();
}


// =====================================
// PG RENT TRACKER
// =====================================

document.getElementById("rentForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const amount = toPaise(document.getElementById("rentAmount").value);
    const dueDate = document.getElementById("rentDueDate").value;
    const status = document.getElementById("rentPaidStatus").value;

    if (amount <= 0 || !dueDate) {
        alert("Please enter valid rent details.");
        return;
    }

    rent = {
        amount: amount,
        dueDate: dueDate,
        status: status,
        month: new Date().toISOString().slice(0, 7)
    };

    saveData();
    displayRent();
    updateDashboard();
});


function displayRent() {
    const container = document.getElementById("rentDetails");

    if (!rent) {
        container.innerHTML = `<div class="empty-state">No rent details added.</div>`;
        return;
    }

    const isOverdue = rent.status === "Pending" &&
        rent.dueDate < new Date().toISOString().slice(0, 10);

    const statusClass = rent.status === "Paid"
        ? "paid"
        : isOverdue ? "overdue" : "pending";

    const statusText = isOverdue ? "Overdue" : rent.status;

    container.innerHTML = `
        <div class="data-row">
            <div class="data-info">
                <strong>Monthly PG Rent</strong>
                <small>Due date: ${getDate(rent.dueDate)}</small>
            </div>

            <div class="data-actions">
                <span class="amount">${formatMoney(rent.amount)}</span>
                <span class="status ${statusClass}">${statusText}</span>
                ${
                    rent.status === "Pending"
                    ? `<button class="delete-btn" onclick="markRentPaid()">Mark Paid</button>`
                    : ""
                }
            </div>
        </div>
    `;

    document.getElementById("rentAmount").value = rent.amount / 100;
    document.getElementById("rentDueDate").value = rent.dueDate;
    document.getElementById("rentPaidStatus").value = rent.status;
}


function markRentPaid() {
    rent.status = "Paid";
    saveData();
    displayRent();
    updateDashboard();
}


// =====================================
// SHARED BILLS
// =====================================

document.getElementById("billForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("billName").value.trim();
    const amount = toPaise(document.getElementById("billAmount").value);
    const dueDate = document.getElementById("billDueDate").value;
    const payerId = Number(document.getElementById("billPayer").value);

    if (!name || amount <= 0 || !dueDate) {
        alert("Enter valid bill details.");
        return;
    }

    const billId = Date.now();

    const selectedPeople = [...roommates];

    const shares = calculateEqualSplit(amount, selectedPeople);

    const expense = {
        id: billId + 1,
        billId: billId,
        name: name,
        amount: amount,
        category: name,
        payerId: payerId,
        shares: shares,
        date: new Date().toISOString().slice(0, 10)
    };

    const bill = {
        id: billId,
        name: name,
        amount: amount,
        dueDate: dueDate,
        payerId: payerId,
        status: "Paid",
        expenseId: expense.id
    };

    bills.push(bill);
    expenses.push(expense);

    saveData();

    this.reset();

    populatePayerDropdowns();
    refreshApp();
});


function displayBills() {
    const container = document.getElementById("billList");

    if (bills.length === 0) {
        container.innerHTML = `<div class="empty-state">No shared bills added yet.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="data-list">
            ${bills.slice().reverse().map(bill => {
                const overdue = bill.status === "Pending" &&
                    bill.dueDate < new Date().toISOString().slice(0, 10);

                const status = overdue ? "Overdue" : bill.status;

                return `
                    <div class="data-row">
                        <div class="data-info">
                            <strong>${bill.name}</strong>
                            <small>
                                Due: ${getDate(bill.dueDate)}
                                · Paid by ${getPersonName(bill.payerId)}
                            </small>
                        </div>

                        <div class="data-actions">
                            <span class="amount">${formatMoney(bill.amount)}</span>
                            <span class="status ${status === "Paid" ? "paid" : overdue ? "overdue" : "pending"}">
                                ${status}
                            </span>
                            <button class="delete-btn" onclick="deleteBill(${bill.id})">
                                Delete
                            </button>
                        </div>
                    </div>
                `;
            }).join("")}
        </div>
    `;
}


function deleteBill(id) {
    if (!confirm("Delete this shared bill?")) return;

    const bill = bills.find(item => item.id === id);

    bills = bills.filter(item => item.id !== id);

    if (bill) {
        expenses = expenses.filter(item => item.id !== bill.expenseId);
    }

    saveData();
    refreshApp();
}


// =====================================
// BALANCE CALCULATION
// =====================================

function calculateBalances() {
    const balances = {};

    roommates.forEach(person => {
        balances[person.id] = 0;
    });

    expenses.forEach(expense => {
        // The person who paid gets credit.
        if (balances[expense.payerId] !== undefined) {
            balances[expense.payerId] += expense.amount;
        }

        // Each participant gets their share deducted.
        expense.shares.forEach(share => {
            if (balances[share.personId] !== undefined) {
                balances[share.personId] -= share.amount;
            }
        });
    });

    return balances;
}


// =====================================
// DASHBOARD
// =====================================


function updateDashboard() {
    const total = expenses.reduce(
        (sum, expense) => sum + expense.amount, 0
    );

    const myPerson = roommates.find(
        person => person.name === currentUser
    );

    const myId = myPerson ? myPerson.id : null;

    // Calculate your total expense share
    const myTotalShare = expenses.reduce((sum, expense) => {
        const myShare = expense.shares.find(
            share => share.personId === myId
        );

        return sum + (myShare ? myShare.amount : 0);
    }, 0);

    // Calculate pending payments from expenses paid by others
    const pending = expenses.reduce((sum, expense) => {
        if (expense.payerId === myId) {
            return sum;
        }

        const myShare = expense.shares.find(
            share => share.personId === myId
        );

        return sum + (myShare ? myShare.amount : 0);
    }, 0);

    document.getElementById("totalExpenses").innerText =
        formatMoney(total);

    document.getElementById("myShare").innerText =
        formatMoney(myTotalShare);

    document.getElementById("pendingPayments").innerText =
        formatMoney(pending);

    if (!rent) {
        document.getElementById("rentStatus").innerText = "Not Set";
        document.getElementById("rentStatusText").innerText =
            "Add your monthly rent";
    } else {
        const overdue = rent.status === "Pending" &&
            rent.dueDate < new Date().toISOString().slice(0, 10);

        document.getElementById("rentStatus").innerText =
            overdue ? "Overdue" : rent.status;

        document.getElementById("rentStatusText").innerText =
            `Due ${getDate(rent.dueDate)}`;
    }

    displayRecentExpenses();
    displayPaymentOverview(calculateBalances());
}


function displayRecentExpenses() {
    const container = document.getElementById("recentExpenses");

    if (expenses.length === 0) {
        container.innerHTML = `<div class="empty-state">No expenses added yet.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="data-list">
            ${expenses.slice().sort((a, b) => b.id - a.id).slice(0, 5).map(expense => `
                <div class="data-row">
                    <div class="data-info">
                        <strong>${expense.name}</strong>
                        <small>${expense.category} · ${getDate(expense.date)}</small>
                    </div>
                    <span class="amount">${formatMoney(expense.amount)}</span>
                </div>
            `).join("")}
        </div>
    `;
}


function displayPaymentOverview(balances) {
    const container = document.getElementById("paymentOverview");

    const people = roommates.filter(person => person.name !== currentUser);

    if (people.length === 0) {
        container.innerHTML = `<div class="empty-state">Add roommates to view balances.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="data-list">
            ${people.map(person => {
                const balance = balances[person.id] || 0;

                let description = "Settled";
                let amount = "₹0.00";

                if (balance > 0) {
                    description = "Owes you";
                    amount = formatMoney(balance);
                } else if (balance < 0) {
                    description = "You owe";
                    amount = formatMoney(Math.abs(balance));
                }

                return `
                    <div class="data-row">
                        <div class="data-info">
                            <strong>${person.name}</strong>
                            <small>${description}</small>
                        </div>
                        <span class="amount">${amount}</span>
                    </div>
                `;
            }).join("")}
        </div>
    `;
}


// =====================================
// REPORTS
// =====================================

function displayReports() {
    displayCategoryReport();
    displayMonthlyReport();
}


function displayCategoryReport() {
    const container = document.getElementById("categoryReport");

    if (expenses.length === 0) {
        container.innerHTML = `<div class="empty-state">No expense data available.</div>`;
        return;
    }

    const categories = {};

    expenses.forEach(expense => {
        categories[expense.category] =
            (categories[expense.category] || 0) + expense.amount;
    });

    const total = Object.values(categories).reduce((a, b) => a + b, 0);

    container.innerHTML = Object.entries(categories)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => {
            const percentage = total ? (amount / total) * 100 : 0;

            return `
                <div class="report-item">
                    <div class="report-label">
                        <strong>${category}</strong>
                        <span>${formatMoney(amount)}</span>
                    </div>
                    <div class="progress">
                        <div class="progress-fill" style="width:${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join("");
}


function displayMonthlyReport() {
    const container = document.getElementById("monthlyReport");

    if (expenses.length === 0) {
        container.innerHTML = `<div class="empty-state">No monthly data available.</div>`;
        return;
    }

    const monthly = {};

    expenses.forEach(expense => {
        const month = getMonthKey(expense.date);

        monthly[month] = (monthly[month] || 0) + expense.amount;
    });

    const entries = Object.entries(monthly).sort((a, b) =>
        b[0].localeCompare(a[0])
    );

    const maximum = Math.max(...entries.map(entry => entry[1]));

    container.innerHTML = entries.map(([month, amount]) => {
        const percentage = maximum ? (amount / maximum) * 100 : 0;

        const displayMonth = new Date(month + "-01T00:00:00")
            .toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric"
            });

        return `
            <div class="report-item">
                <div class="report-label">
                    <strong>${displayMonth}</strong>
                    <span>${formatMoney(amount)}</span>
                </div>
                <div class="progress">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    }).join("");
}


// =====================================
// REFRESH ALL SECTIONS
// =====================================

function refreshApp() {
    saveData();

    displayRoommates();
    displayRent();
    displayBills();
    displayExpenses();
    displayReports();
    updateDashboard();
}


// =====================================
// NAVIGATION
// =====================================

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function() {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
    });
});


// =====================================
// QUICK EXPENSE BUTTON
// =====================================

document.getElementById("quickExpenseBtn").addEventListener("click", function() {
    document.getElementById("expenses").scrollIntoView({
        behavior: "smooth"
    });

    document.getElementById("expenseName").focus();
});


// =====================================
// START APPLICATION
// =====================================

initializeApp();
