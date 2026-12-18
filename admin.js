
const express = require("express");
const crypto = require("crypto");
const db = require("./database");

const router = express.Router();
const sessions = new Map();

const SESSION_DURATION = 60 * 60 * 1000;

// Compare credentials
function sameValue(a, b) {
    const hash = value =>
        crypto.createHash("sha256").update(value).digest();

    return crypto.timingSafeEqual(hash(a), hash(b));
}

// Admin login
router.post("/login", (req, res) => {
    res.set("Cache-Control", "no-store");

    const { username, password } = req.body || {};

    if (!process.env.ADMIN_USERNAME ||
        !process.env.ADMIN_PASSWORD) {
        return res.status(503).json({
            error: "Admin credentials are not configured."
        });
    }

    if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        !sameValue(username, process.env.ADMIN_USERNAME) ||
        !sameValue(password, process.env.ADMIN_PASSWORD)
    ) {
        return res.status(401).json({
            error: "Invalid username or password."
        });
    }

    for (const [token, expires] of sessions) {
        if (expires <= Date.now()) {
            sessions.delete(token);
        }
    }

    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, Date.now() + SESSION_DURATION);

    res.json({ token });
});

// Check administrator authorization
function requireAdmin(req, res, next) {
    res.set("Cache-Control", "no-store");

    const authorization = req.headers.authorization || "";

    const token = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : "";

    const expires = sessions.get(token);

    if (!expires || expires <= Date.now()) {
        sessions.delete(token);

        return res.status(401).json({
            error: "Admin login required."
        });
    }

    req.adminToken = token;
    next();
}

// View all reports including private reporter details
router.get("/admin/items", requireAdmin, (req, res) => {
    const items = db.prepare(`
        SELECT * FROM items ORDER BY id DESC
    `).all();

    res.json(items);
});

// Mark an item as returned
router.patch("/items/:id/status", requireAdmin, (req, res) => {
    if (req.body?.status !== "Returned") {
        return res.status(400).json({
            error: "Invalid status."
        });
    }

    const item = db.prepare(
        "SELECT * FROM items WHERE id = ?"
    ).get(req.params.id);

    if (!item) {
        return res.status(404).json({
            error: "Item not found."
        });
    }

    if (item.status !== "Open") {
        return res.status(409).json({
            error: "This item has already been returned."
        });
    }

    db.prepare(`
        UPDATE items SET status = 'Returned'
        WHERE id = ?
    `).run(req.params.id);

    const updated = db.prepare(
        "SELECT * FROM items WHERE id = ?"
    ).get(req.params.id);

    res.json(updated);
});

// Delete report
router.delete("/items/:id", requireAdmin, (req, res) => {
    const result = db.prepare(
        "DELETE FROM items WHERE id = ?"
    ).run(req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            error: "Item not found."
        });
    }

    res.json({
        message: "Item deleted successfully."
    });
});

// Admin logout
router.post("/logout", requireAdmin, (req, res) => {
    sessions.delete(req.adminToken);

    res.json({
        message: "Logged out successfully."
    });
});

module.exports = router;
