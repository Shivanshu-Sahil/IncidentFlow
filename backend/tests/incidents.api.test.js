const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");

dotenv.config({ quiet: true });

// Load app after environment variables are configured
const app = require("../src/app");

let authToken;

beforeAll(async () => {
    // Verify required environment variables
    if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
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

    // Generate a valid JWT for protected routes
    authToken = jwt.sign(
        { email: process.env.ADMIN_EMAIL },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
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
            severity: "medium"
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

});