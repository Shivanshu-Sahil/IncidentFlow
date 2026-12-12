const express = require("express");

const {
    createIncident,
    getIncidents,
    getIncidentStats,
    updateIncident,
    updateIncidentStatus,
    deleteIncident
} = require("../controllers/incidentController");

const router = express.Router();

// Dashboard statistics
router.get("/stats", getIncidentStats);

// Create an incident
router.post("/", createIncident);

// Get incidents with search, filtering and sorting
router.get("/", getIncidents);

// Update incident details
router.put("/:id", updateIncident);

// Update incident status
router.patch("/:id/status", updateIncidentStatus);

// Delete an incident
router.delete("/:id", deleteIncident);

module.exports = router;