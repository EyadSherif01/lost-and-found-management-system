
const itemsList = document.getElementById("itemsList");
const reportForm = document.getElementById("reportForm");
const message = document.getElementById("message");

const search = document.getElementById("search");
const filter = document.getElementById("filter");
const statusFilter = document.getElementById("statusFilter");

const state = {
    items: [],
    search: "",
    type: "",
    status: ""
};

let requestVersion = 0;

// Render items on the website
function renderItems() {
    itemsList.replaceChildren();

    if (state.items.length === 0) {
        itemsList.textContent = "No items found.";
        return;
    }

    state.items.forEach(item => {
        const card = document.createElement("article");
        card.className = "item-card";

        const title = document.createElement("h3");
        title.textContent = item.name;
        card.appendChild(title);

        const details = [
            `Type: ${item.type}`,
            `Description: ${item.description}`,
            `Location: ${item.location}`,
            `Date: ${item.date}`,
            `Status: ${item.status}`
        ];

        details.forEach(detail => {
            const p = document.createElement("p");
            p.textContent = detail;
            card.appendChild(p);
        });

        itemsList.appendChild(card);
    });
}

// Load items from the API
async function loadItems() {
    const version = ++requestVersion;

    state.search = search.value;
    state.type = filter.value;
    state.status = statusFilter.value;

    const params = new URLSearchParams({
        search: state.search,
        type: state.type,
        status: state.status
    });

    try {
        const response = await fetch(`/api/items?${params}`);

        if (!response.ok) {
            throw new Error("Unable to load items.");
        }

        const items = await response.json();

        if (version !== requestVersion) return;

        state.items = items;
        renderItems();

    } catch (error) {
        if (version !== requestVersion) return;
        itemsList.textContent = error.message;
    }
}

// Submit a new report
reportForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = reportForm.querySelector("button");
    button.disabled = true;

    const data = Object.fromEntries(new FormData(reportForm));

    try {
        const response = await fetch("/api/items", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error);
        }

        message.textContent = "Report submitted successfully!";
        message.style.color = "green";

        reportForm.reset();

        search.value = "";
        filter.value = "";
        statusFilter.value = "";

        await loadItems();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    } finally {
        button.disabled = false;
    }
});

// Search and filter events
search.addEventListener("input", loadItems);
filter.addEventListener("change", loadItems);
statusFilter.addEventListener("change", loadItems);


// Admin functionality
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const adminPanel = document.getElementById("adminPanel");

let adminToken = "";

// Clear the local admin session
function clearAdminSession() {
    adminToken = "";
    adminPanel.replaceChildren();
    adminPanel.hidden = true;
    loginForm.hidden = false;
}

// Make an authorized API request
async function adminRequest(url, method = "GET", data) {
    const response = await fetch(url, {
        method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${adminToken}`
        },
        body: data ? JSON.stringify(data) : undefined
    });

    const result = await response.json();

    if (!response.ok) {
        if (response.status === 401) {
            clearAdminSession();
        }

        throw new Error(result.error);
    }

    return result;
}

// Display administrator messages
function showAdminMessage(text, error = false) {
    loginMessage.textContent = text;
    loginMessage.style.color = error ? "red" : "green";
}

// Login
loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = loginForm.querySelector("button");
    button.disabled = true;

    const data = Object.fromEntries(new FormData(loginForm));

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error);
        }

        adminToken = result.token;

        loginForm.reset();
        loginForm.hidden = true;
        adminPanel.hidden = false;

        showAdminMessage("Login successful!");
        await loadAdminItems();

    } catch (error) {
        showAdminMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
});

// View all reports and private student information
async function loadAdminItems() {
    if (!adminToken) return;

    try {
        const items = await adminRequest("/api/admin/items");

        adminPanel.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Manage Reports";
        adminPanel.appendChild(heading);

        const refreshButton = document.createElement("button");
        refreshButton.textContent = "Refresh Reports";
        refreshButton.onclick = loadAdminItems;
        adminPanel.appendChild(refreshButton);

        const logoutButton = document.createElement("button");
        logoutButton.textContent = "Logout";
        logoutButton.onclick = logout;
        adminPanel.appendChild(logoutButton);

        if (items.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "No reports found.";
            adminPanel.appendChild(empty);
        }

        items.forEach(item => {
            const card = document.createElement("article");
            card.className = "item-card";
            card.style.marginTop = "15px";

            const title = document.createElement("h3");
            title.textContent = `#${item.id} - ${item.name}`;
            card.appendChild(title);

            const details = [
                `Type: ${item.type}`,
                `Description: ${item.description}`,
                `Location: ${item.location}`,
                `Date: ${item.date}`,
                `Status: ${item.status}`,
                `Student: ${item.student_name || "Not provided"}`,
                `Email: ${item.student_email || "Not provided"}`
            ];

            details.forEach(detail => {
                const p = document.createElement("p");
                p.textContent = detail;
                card.appendChild(p);
            });

            if (item.status === "Open") {
                const returnButton = document.createElement("button");
                returnButton.textContent = "Mark as Returned";
                returnButton.onclick = () =>
                    updateItem(item.id, returnButton);
                card.appendChild(returnButton);
            }

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.style.background = "#b91c1c";
            deleteButton.style.marginLeft = "8px";
            deleteButton.onclick = () =>
                deleteItem(item.id, deleteButton);

            card.appendChild(deleteButton);
            adminPanel.appendChild(card);
        });

    } catch (error) {
        showAdminMessage(error.message, true);
    }
}

// Mark report as returned
async function updateItem(id, button) {
    if (!confirm("Confirm that the item was returned to its owner?")) {
        return;
    }

    button.disabled = true;

    try {
        await adminRequest(`/api/items/${id}/status`, "PATCH", {
            status: "Returned"
        });

        showAdminMessage("Item marked as returned.");
        await loadAdminItems();
        await loadItems();

    } catch (error) {
        showAdminMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
}

// Delete report
async function deleteItem(id, button) {
    if (!confirm("Are you sure you want to delete this report?")) {
        return;
    }

    button.disabled = true;

    try {
        await adminRequest(`/api/items/${id}`, "DELETE");

        showAdminMessage("Report deleted successfully.");
        await loadAdminItems();
        await loadItems();

    } catch (error) {
        showAdminMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
}

// Logout
async function logout() {
    try {
        await adminRequest("/api/logout", "POST");
        showAdminMessage("Logged out successfully.");
    } catch (error) {
        showAdminMessage(error.message, true);
    } finally {
        clearAdminSession();
    }
}

// Load public items when the page opens
loadItems();
