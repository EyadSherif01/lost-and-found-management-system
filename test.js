
const assert = require("node:assert/strict");

const BASE = "http://127.0.0.1:3000/api";

let token = "";
let itemId = null;

async function request(endpoint, method = "GET", data, auth = false) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (auth) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(BASE + endpoint, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined
    });

    return {
        status: response.status,
        body: await response.json()
    };
}

async function runTests() {
    const report = {
        studentName: "Regression Test Student",
        studentEmail: "regression@msa.edu.eg",
        name: `Regression Test ${Date.now()}`,
        type: "Found",
        description: "Automated test item",
        location: "D101",
        date: "2026-12-18"
    };

    try {
        // Test 1: Read items
        let result = await request("/items");
        assert.equal(result.status, 200);
        assert.ok(Array.isArray(result.body));
        console.log("PASS: Browse reports");

        // Test 2: Invalid report
        result = await request("/items", "POST", {
            ...report,
            studentEmail: "invalid@example.com"
        });

        assert.equal(result.status, 400);

        result = await request(
            "/items?search=" + encodeURIComponent(report.name)
        );
        assert.equal(result.body.length, 0);
        console.log("PASS: Invalid report rejected without saving");

        // Test 3: Create report
        result = await request("/items", "POST", report);
        assert.equal(result.status, 201);

        itemId = result.body.id;

        assert.equal(result.body.status, "Open");
        console.log("PASS: Create report");

        // Test 4: Search
        result = await request(
            "/items?search=" + encodeURIComponent(report.name)
        );

        assert.equal(result.body.length, 1);
        assert.equal(result.body[0].id, itemId);
        console.log("PASS: Search reports");

        // Test 5: Privacy
        assert.equal(result.body[0].student_email, undefined);
        assert.equal(result.body[0].student_name, undefined);

        result = await request("/admin/items");
        assert.equal(result.status, 401);
        console.log("PASS: Reporter privacy");

        // Test 6: Unauthorized update
        result = await request(
            `/items/${itemId}/status`, "PATCH",
            { status: "Returned" }
        );

        assert.equal(result.status, 401);

        result = await request(`/items/${itemId}`);
        assert.equal(result.body.status, "Open");
        console.log("PASS: Unauthorized update blocked");

        // Test 7: Admin login
        result = await request("/login", "POST", {
            username: process.env.ADMIN_USERNAME,
            password: process.env.ADMIN_PASSWORD
        });

        assert.equal(result.status, 200);
        assert.ok(result.body.token);

        token = result.body.token;
        console.log("PASS: Administrator login");

        // Test 8: Admin contact access
        result = await request("/admin/items", "GET", undefined, true);

        assert.equal(result.status, 200);
        const saved = result.body.find(item => item.id === itemId);
        assert.equal(saved.student_email, report.studentEmail);
        console.log("PASS: Authorized reporter contact access");

        // Test 9: Update status
        result = await request(
            `/items/${itemId}/status`, "PATCH",
            { status: "Returned" }, true
        );

        assert.equal(result.status, 200);

        result = await request(`/items/${itemId}`);
        assert.equal(result.body.status, "Returned");
        console.log("PASS: Update report status");

        // Test 10: Business rule
        result = await request(
            `/items/${itemId}/status`, "PATCH",
            { status: "Returned" }, true
        );

        assert.equal(result.status, 409);
        console.log("PASS: Repeated return rejected");

        // Test 11: Delete
        result = await request(
            `/items/${itemId}`, "DELETE", undefined, true
        );

        assert.equal(result.status, 200);

        result = await request(`/items/${itemId}`);
        assert.equal(result.status, 404);
        itemId = null;

        console.log("PASS: Delete report");

        // Test 12: Logout
        result = await request(
            "/logout", "POST", undefined, true
        );

        assert.equal(result.status, 200);

        result = await request(
            "/admin/items", "GET", undefined, true
        );

        assert.equal(result.status, 401);
        token = "";

        console.log("PASS: Logout invalidates session");
        console.log("\nAll 12 regression tests passed!");

    } finally {
        if (itemId && token) {
            await request(`/items/${itemId}`, "DELETE",
                undefined, true);
        }

        if (token) {
            await request("/logout", "POST", undefined, true);
        }
    }
}

runTests().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});
