
const express = require("express");
const path = require("path");
const db = require("./database");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "16kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Fields that can be viewed publicly
const publicFields = `
    id, name, type, description, location,
    date, status, created_at
`;

// Get and search items
app.get("/api/items", (req, res) => {
    const { search = "", type = "", status = "" } = req.query;

    if (
        typeof search !== "string" ||
        !["", "Lost", "Found"].includes(type) ||
        !["", "Open", "Returned"].includes(status)
    ) {
        return res.status(400).json({
            error: "Invalid search filters."
        });
    }

    const items = db.prepare(`
        SELECT ${publicFields} FROM items
        WHERE (instr(lower(name), lower(?)) > 0
            OR instr(lower(location), lower(?)) > 0)
        AND (? = '' OR type = ?)
        AND (? = '' OR status = ?)
        ORDER BY id DESC
    `).all(search.trim(), search.trim(), type, type, status, status);

    res.json(items);
});

// Get one item
app.get("/api/items/:id", (req, res) => {
    const item = db.prepare(`
        SELECT ${publicFields} FROM items WHERE id = ?
    `).get(req.params.id);

    if (!item) {
        return res.status(404).json({
            error: "Item not found."
        });
    }

    res.json(item);
});

// Create a report
app.post("/api/items", (req, res) => {
    const {
        name,
        type,
        description,
        location,
        date,
        studentName,
        studentEmail
    } = req.body || {};

    const fields = [
        name, description, location,
        date, studentName, studentEmail
    ];

    if (fields.some(field =>
        typeof field !== "string" || !field.trim()
    )) {
        return res.status(400).json({
            error: "All fields are required."
        });
    }

    if (
        name.trim().length > 100 ||
        description.trim().length > 500 ||
        location.trim().length > 150 ||
        studentName.trim().length > 100 ||
        studentEmail.trim().length > 254
    ) {
        return res.status(400).json({
            error: "Input exceeds the allowed length."
        });
    }

    if (!/^[^\s@]+@msa\.edu\.eg$/i.test(studentEmail.trim())) {
        return res.status(400).json({
            error: "Please enter a valid MSA university email."
        });
    }

    if (!["Lost", "Found"].includes(type)) {
        return res.status(400).json({
            error: "Invalid report type."
        });
    }

    const parsedDate = new Date(date);

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
    ) {
        return res.status(400).json({
            error: "Invalid date."
        });
    }

    const result = db.prepare(`
        INSERT INTO items (
            name, type, description, location, date,
            student_name, student_email
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        name.trim(),
        type,
        description.trim(),
        location.trim(),
        date,
        studentName.trim(),
        studentEmail.trim().toLowerCase()
    );

    const item = db.prepare(`
        SELECT ${publicFields} FROM items WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(item);
});
app.use("/api", require("./admin"));
// Controlled error handling
app.use((err, req, res, next) => {
    console.error(err.message);

    res.status(err.status === 400 ? 400 :
        err.status === 413 ? 413 : 500).json({
        error: "Unable to process the request."
    });
});

app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
