
const { DatabaseSync } = require("node:sqlite");
const fs = require("fs");
const path = require("path");

const dataFolder = path.join(__dirname, "data");

fs.mkdirSync(dataFolder, { recursive: true });

const db = new DatabaseSync(
    path.join(dataFolder, "campusfind.db")
);

db.exec(`
    CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('Lost', 'Found')),
        description TEXT NOT NULL,
        location TEXT NOT NULL,
        date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Open'
            CHECK (status IN ('Open', 'Returned')),
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        student_name TEXT,
        student_email TEXT
    )
`);

// Update the existing database without deleting saved reports
const columns = db.prepare(
    "PRAGMA table_info(items)"
).all().map(column => column.name);

if (!columns.includes("student_name")) {
    db.exec("ALTER TABLE items ADD COLUMN student_name TEXT");
}

if (!columns.includes("student_email")) {
    db.exec("ALTER TABLE items ADD COLUMN student_email TEXT");
}

module.exports = db;
