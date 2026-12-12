const Incident = require("../models/Incident");

// @desc    Create a new incident
// @route   POST /api/incidents
// @access  Public
const createIncident = async (req, res, next) => {
    try {
        const { title, description, severity, owner, service } = req.body || {};

        const incident = await Incident.create({
            title,
            description,
            severity,
            owner,
            service,
            activityLog: [
                {
                    action: "Incident created"
                }
            ]
        });

        res.status(201).json(incident);

    } catch (error) {
        next(error);
    }
};


// @desc    Get all incidents with search, filters and sorting
// @route   GET /api/incidents
// @access  Public
const getIncidents = async (req, res, next) => {
    try {
        const {
            search,
            status,
            severity,
            service,
            sort
        } = req.query;

        // Build the MongoDB filter
        const filter = {};

        // Filter by status
        if (status) {
            const allowedStatuses = ["open", "investigating", "resolved"];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid status filter."
                });
            }

            filter.status = status;
        }

        // Filter by severity
        if (severity) {
            const allowedSeverities = ["low", "medium", "high", "critical"];

            if (!allowedSeverities.includes(severity)) {
                return res.status(400).json({
                    message: "Invalid severity filter."
                });
            }

            filter.severity = severity;
        }

        // Filter by service (case-insensitive exact match)
        if (service && service.trim()) {
            filter.service = {
                $regex: `^${service.trim()}$`,
                $options: "i"
            };
        }

        // Search by title or description
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            filter.$or = [
                { title: { $regex: escapedSearch, $options: "i" } },
                { description: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        // Sorting: newest first by default
        let sortOrder = -1;

        if (sort === "oldest") {
            sortOrder = 1;
        } else if (sort && sort !== "newest") {
            return res.status(400).json({
                message: "Invalid sort value. Use newest or oldest."
            });
        }

        const incidents = await Incident.find(filter)
            .sort({ createdAt: sortOrder });

        res.status(200).json({
            count: incidents.length,
            incidents
        });

    } catch (error) {
        next(error);
    }
};

// @desc    Get incident dashboard statistics
// @route   GET /api/incidents/stats
// @access  Public
const getIncidentStats = async (req, res, next) => {
    try {
        const [
            total,
            open,
            investigating,
            resolved,
            low,
            medium,
            high,
            critical
        ] = await Promise.all([
            Incident.countDocuments(),
            Incident.countDocuments({ status: "open" }),
            Incident.countDocuments({ status: "investigating" }),
            Incident.countDocuments({ status: "resolved" }),
            Incident.countDocuments({ severity: "low" }),
            Incident.countDocuments({ severity: "medium" }),
            Incident.countDocuments({ severity: "high" }),
            Incident.countDocuments({ severity: "critical" })
        ]);

        res.status(200).json({
            total,
            statusBreakdown: {
                open,
                investigating,
                resolved
            },
            severityBreakdown: {
                low,
                medium,
                high,
                critical
            }
        });

    } catch (error) {
        next(error);
    }
};


// @desc    Update incident details
// @route   PUT /api/incidents/:id
// @access  Public
const updateIncident = async (req, res, next) => {
    try {
        const { title, description, severity, owner, service } = req.body || {};

        // Allow updates only to these fields
        const updates = {};

        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (severity !== undefined) updates.severity = severity;
        if (owner !== undefined) updates.owner = owner;
        if (service !== undefined) updates.service = service;

        // Prevent empty update requests
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Please provide at least one field to update."
            });
        }

        const incident = await Incident.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        // Check whether incident exists
        if (!incident) {
            return res.status(404).json({
                message: "Incident not found."
            });
        }

        // Record activity
        incident.activityLog.push({
            action: "Incident details updated"
        });

        await incident.save();

        res.status(200).json(incident);

    } catch (error) {
        next(error);
    }
};


// @desc    Update incident status
// @route   PATCH /api/incidents/:id/status
// @access  Public
const updateIncidentStatus = async (req, res, next) => {
    try {
        const { status } = req.body || {};

        const allowedStatuses = ["open", "investigating", "resolved"];

        // Validate status
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status. Allowed values: open, investigating, resolved."
            });
        }

        const incident = await Incident.findByIdAndUpdate(
            req.params.id,
            {
                status,
                $push: {
                    activityLog: {
                        action: `Status changed to ${status}`
                    }
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found."
            });
        }

        res.status(200).json(incident);

    } catch (error) {
        next(error);
    }
};


// @desc    Delete an incident
// @route   DELETE /api/incidents/:id
// @access  Public
const deleteIncident = async (req, res, next) => {
    try {
        const incident = await Incident.findByIdAndDelete(req.params.id);

        if (!incident) {
            return res.status(404).json({
                message: "Incident not found."
            });
        }

        res.status(200).json({
            message: "Incident deleted successfully.",
            deletedIncident: incident._id
        });

    } catch (error) {
        next(error);
    }
};


module.exports = {
    createIncident,
    getIncidents,
    getIncidentStats,
    updateIncident,
    updateIncidentStatus,
    deleteIncident
};