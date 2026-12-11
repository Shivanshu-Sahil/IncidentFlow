
const express = require("express");
const cors = require("cors");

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

// API routes will be registered here later

// 404 middleware
app.use(notFound);

// Error handler must be last
app.use(errorHandler);

module.exports = app;
