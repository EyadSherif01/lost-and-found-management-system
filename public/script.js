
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

// Admin login will be connected in the next step
document.getElementById("loginForm")
    .addEventListener("submit", event => {
        event.preventDefault();
        document.getElementById("loginMessage").textContent =
            "Admin login is not available yet.";
    });

// Load items when the page opens
loadItems();
