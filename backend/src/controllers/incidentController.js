const Incident = require("../models/Incident");

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeOptionalField = (value, defaultValue) => {
    if (typeof value === "string" && !value.trim()) {
        return defaultValue;
    }

    return value;
};

// @desc    Create a new incident
// @route   POST /api/incidents
// @access  Private (JWT)
const createIncident = async (req, res, next) => {
    try {
        const { title, description, severity, owner, service } = req.body || {};

        const incident = await Incident.create({
            title,
            description,
            severity,
            owner: normalizeOptionalField(owner, undefined),
            service: normalizeOptionalField(service, undefined),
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
// @access  Private (JWT)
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

        // Validate query parameter types:
        // Repeated params (e.g. ?search=a&search=b) parse as arrays and
        // bracket syntax (?search[x]=a) as objects. Both would crash
        // .trim() below with a TypeError, so reject them as bad input.
        if (
            (search !== undefined && typeof search !== "string") ||
            (service !== undefined && typeof service !== "string")
        ) {
            return res.status(400).json({
                message: "Search and service filters must be single text values."
            });
        }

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

        // Filter by service (case-insensitive substring match)
        // Escape regex metacharacters so names like "auth+" or "api.v2"
        // are matched literally, same as the search filter below.
        if (service && service.trim()) {
            const escapedService = escapeRegex(service.trim());

            filter.service = {
                $regex: escapedService,
                $options: "i"
            };
        }

        // Search by title or description
        if (search && search.trim()) {
            const escapedSearch = escapeRegex(search.trim());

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

const mapFacetCounts = (rows = [], keys) => {
    const counts = Object.fromEntries(keys.map((key) => [key, 0]));

    for (const row of rows) {
        if (Object.prototype.hasOwnProperty.call(counts, row._id)) {
            counts[row._id] = row.count;
        }
    }

    return counts;
};

// @desc    Get incident dashboard statistics
// @route   GET /api/incidents/stats
// @access  Private (JWT)
const getIncidentStats = async (req, res, next) => {
    try {
        const [stats] = await Incident.aggregate([
            {
                $facet: {
                    total: [{ $count: "count" }],
                    byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
                    bySeverity: [{ $group: { _id: "$severity", count: { $sum: 1 } } }]
                }
            }
        ]);

        const total = stats?.total?.[0]?.count || 0;
        const statusBreakdown = mapFacetCounts(stats?.byStatus, [
            "open",
            "investigating",
            "resolved"
        ]);
        const severityBreakdown = mapFacetCounts(stats?.bySeverity, [
            "low",
            "medium",
            "high",
            "critical"
        ]);

        res.status(200).json({
            total,
            statusBreakdown,
            severityBreakdown
        });

    } catch (error) {
        next(error);
    }
};


// @desc    Update incident details
// @route   PUT /api/incidents/:id
// @access  Private (JWT)
const updateIncident = async (req, res, next) => {
    try {
        const { title, description, severity, owner, service } = req.body || {};

        // Allow updates only to these fields
        const updates = {};

        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (severity !== undefined) updates.severity = severity;
        if (owner !== undefined) updates.owner = normalizeOptionalField(owner, "Unassigned");
        if (service !== undefined) updates.service = normalizeOptionalField(service, "General");

        // Prevent empty update requests
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Please provide at least one field to update."
            });
        }

        // Single atomic update: apply whitelisted fields and append the
        // audit entry in one operation, so concurrent updates cannot
        // lose activity entries or fail with a VersionError after the
        // field update has already been persisted.
        const incident = await Incident.findByIdAndUpdate(
            req.params.id,
            {
                $set: updates,
                $push: {
                    activityLog: {
                        action: "Incident details updated"
                    }
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        // Check whether incident exists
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


// @desc    Update incident status
// @route   PATCH /api/incidents/:id/status
// @access  Private (JWT)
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
                $set: { status },
                $push: {
                    activityLog: {
                        action: `Status changed to ${status}`
                    }
                }
            },
            {
                returnDocument: "after",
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
// @access  Private (JWT)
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