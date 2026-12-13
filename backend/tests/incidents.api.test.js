const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

dotenv.config({ quiet: true });

// Load app after environment variables are configured
const app = require("../src/app");

let authToken;

beforeAll(async () => {
    // Verify required environment variables
    if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || !process.env.ADMIN_EMAIL) {
        throw new Error("Required test environment variables are missing.");
    }

    // Connect explicitly to the isolated test database
    await mongoose.connect(process.env.MONGODB_URI, {
        dbName: "incidentflow_test"
    });

    // Safety check
    if (mongoose.connection.name !== "incidentflow_test") {
        throw new Error("Refusing to run tests against a non-test database.");
    }

    // Ensure a clean test database even if a prior run exited early
    await mongoose.connection.dropDatabase();

    // Generate a valid JWT for protected routes
    authToken = jwt.sign(
        { email: process.env.ADMIN_EMAIL },
        process.env.JWT_SECRET,
        { algorithm: "HS256", expiresIn: "1h" }
    );
});

afterAll(async () => {
    // Only drop the dedicated test database
    if (
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === "incidentflow_test"
    ) {
        await mongoose.connection.dropDatabase();
    }

    await mongoose.connection.close();
});

describe("IncidentFlow API Tests", () => {

    let incidentId;

    // 1. Health check
    test("GET /health should return 200", async () => {
        const response = await request(app)
            .get("/health");

        expect(response.statusCode).toBe(200);
        expect(response.body.status).toBe("ok");
    });

    // 2. Create incident with default values
    test("POST /api/incidents should create an incident", async () => {
        const response = await request(app)
            .post("/api/incidents")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Redis connection failure",
                description: "Redis service is unavailable",
                service: "Redis"
            });

        expect(response.statusCode).toBe(201);

        expect(response.body.status).toBe("open");
        expect(response.body.severity).toBe("medium");

        expect(response.body.activityLog).toHaveLength(1);
        expect(response.body.activityLog[0].action)
            .toBe("Incident created");

        incidentId = response.body._id;
    });

    // 3. Missing title validation
    test("POST /api/incidents should reject missing title", async () => {
        const response = await request(app)
            .post("/api/incidents")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                description: "Missing title",
                service: "Redis"
            });

        expect(response.statusCode).toBe(400);
    });

    // 4. Invalid severity validation
    test("POST /api/incidents should reject invalid severity", async () => {
        const response = await request(app)
            .post("/api/incidents")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Invalid severity test",
                severity: "urgent"
            });

        expect(response.statusCode).toBe(400);
    });

    // 5. Fetch incidents
    test("GET /api/incidents should return incidents", async () => {
    const response = await request(app)
        .get("/api/incidents")
        .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);

    expect(Array.isArray(response.body.incidents)).toBe(true);
    expect(response.body.incidents.length).toBeGreaterThanOrEqual(1);
    expect(response.body.count).toBeGreaterThanOrEqual(1);
    });

    // 6. Search and filter
    test("GET /api/incidents should support search and filters", async () => {
    const response = await request(app)
        .get("/api/incidents")
        .query({
            search: "redis",
            status: "open",
            severity: "medium",
            service: "red"
        })
        .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);

    expect(Array.isArray(response.body.incidents)).toBe(true);
    expect(response.body.incidents.length).toBeGreaterThanOrEqual(1);

    expect(response.body.incidents[0].status).toBe("open");
    expect(response.body.incidents[0].severity).toBe("medium");
    });

    // 7. Special characters in search
    test("GET /api/incidents should safely handle special search characters", async () => {
        const response = await request(app)
            .get("/api/incidents")
            .query({ search: "redis.*" })
            .set("Authorization", `Bearer ${authToken}`);

        expect(response.statusCode).toBe(200);
    });

    test("GET /api/incidents should safely handle special characters in service filter", async () => {
    const response = await request(app)
        .get("/api/incidents")
        .query({
            service: "Redis.*"
        })
        .set("Authorization", `Bearer ${authToken}`);

    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.body.incidents)).toBe(true);
    expect(response.body.incidents).toHaveLength(0);
    });

    // 8. Statistics
    test("GET /api/incidents/stats should return accurate counts", async () => {
        const response = await request(app)
            .get("/api/incidents/stats")
            .set("Authorization", `Bearer ${authToken}`);

        expect(response.statusCode).toBe(200);

        expect(response.body.total).toBe(1);
        expect(response.body.statusBreakdown.open).toBe(1);
        expect(response.body.severityBreakdown.medium).toBe(1);
    });

    // 9. Update incident details
    test("PUT /api/incidents/:id should update incident details", async () => {
        const response = await request(app)
            .put(`/api/incidents/${incidentId}`)
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Redis connection restored"
            });

        expect(response.statusCode).toBe(200);

        expect(response.body.title)
            .toBe("Redis connection restored");

        expect(response.body.activityLog).toHaveLength(2);

        expect(response.body.activityLog[1].action)
            .toBe("Incident details updated");
    });

    // 10. Empty update body
    test("PUT /api/incidents/:id should reject empty body", async () => {
        const response = await request(app)
            .put(`/api/incidents/${incidentId}`)
            .set("Authorization", `Bearer ${authToken}`)
            .send({});

        expect(response.statusCode).toBe(400);
    });

    // 11. Change incident status
    test("PATCH /api/incidents/:id/status should update status", async () => {
        const response = await request(app)
            .patch(`/api/incidents/${incidentId}/status`)
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                status: "investigating"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.status).toBe("investigating");

        const lastActivity =
            response.body.activityLog[response.body.activityLog.length - 1];

        expect(lastActivity.action)
            .toBe("Status changed to investigating");
    });

    // 12. Invalid status
    test("PATCH /api/incidents/:id/status should reject invalid status", async () => {
        const response = await request(app)
            .patch(`/api/incidents/${incidentId}/status`)
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                status: "completed"
            });

        expect(response.statusCode).toBe(400);
    });

    // 13. Delete incident
    test("DELETE /api/incidents/:id should delete incident", async () => {
        const response = await request(app)
            .delete(`/api/incidents/${incidentId}`)
            .set("Authorization", `Bearer ${authToken}`);

        expect(response.statusCode).toBe(200);
    });

    // 14. Delete same incident again
    test("DELETE /api/incidents/:id should return 404 for deleted incident", async () => {
        const response = await request(app)
            .delete(`/api/incidents/${incidentId}`)
            .set("Authorization", `Bearer ${authToken}`);

        expect(response.statusCode).toBe(404);
    });

    // 15. Malformed ObjectId
    test("DELETE /api/incidents/invalid-id should return 400", async () => {
        const response = await request(app)
            .delete("/api/incidents/invalid-id")
            .set("Authorization", `Bearer ${authToken}`);

        expect(response.statusCode).toBe(400);
    });

    // 16. Blank owner/service normalization
    test("POST and PUT /api/incidents should normalize blank owner and service to defaults", async () => {
        const createRes = await request(app)
            .post("/api/incidents")
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                title: "Blank defaults test",
                description: "Testing blank owner and service normalization",
                owner: "   ",
                service: ""
            });

        expect(createRes.statusCode).toBe(201);
        expect(createRes.body.owner).toBe("Unassigned");
        expect(createRes.body.service).toBe("General");

        const createdId = createRes.body._id;

        const updateRes = await request(app)
            .put(`/api/incidents/${createdId}`)
            .set("Authorization", `Bearer ${authToken}`)
            .send({
                owner: "",
                service: "  "
            });

        expect(updateRes.statusCode).toBe(200);
        expect(updateRes.body.owner).toBe("Unassigned");
        expect(updateRes.body.service).toBe("General");

        await request(app)
            .delete(`/api/incidents/${createdId}`)
            .set("Authorization", `Bearer ${authToken}`);
    });

});

describe("IncidentFlow Auth Tests", () => {

    let originalAdminEmail;
    let originalAdminPasswordHash;

    beforeAll(() => {
        originalAdminEmail = process.env.ADMIN_EMAIL;
        originalAdminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
        process.env.ADMIN_EMAIL = "test-admin@example.com";
        process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync("TestPass123!", 4);
    });

    afterAll(() => {
        process.env.ADMIN_EMAIL = originalAdminEmail;
        process.env.ADMIN_PASSWORD_HASH = originalAdminPasswordHash;
    });

    test("GET /api/incidents without token should return 401", async () => {
        const response = await request(app).get("/api/incidents");

        expect(response.statusCode).toBe(401);
    });

    test("GET /api/incidents with token for non-admin email should return 401", async () => {
        const otherToken = jwt.sign(
            { email: "someone-else@example.com" },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        const response = await request(app)
            .get("/api/incidents")
            .set("Authorization", `Bearer ${otherToken}`);

        expect(response.statusCode).toBe(401);
    });

    test("POST /api/auth/login should reject invalid password with 401", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test-admin@example.com",
                password: "WrongPassword!"
            });

        expect(response.statusCode).toBe(401);
    });

    test("POST /api/auth/login should return token for valid credentials", async () => {
        const loginRes = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test-admin@example.com",
                password: "TestPass123!"
            });

        expect(loginRes.statusCode).toBe(200);
        expect(typeof loginRes.body.token).toBe("string");

        const protectedRes = await request(app)
            .get("/api/incidents")
            .set("Authorization", `Bearer ${loginRes.body.token}`);

        expect(protectedRes.statusCode).toBe(200);
    });

});