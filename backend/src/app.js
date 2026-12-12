const express = require("express");
const cors = require("cors");

const incidentRoutes = require("./routes/incidentRoutes");

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Incident API routes
app.use("/api/incidents", incidentRoutes);

// 404 middleware
app.use(notFound);

// Error handler must be last
app.use(errorHandler);

module.exports = app;