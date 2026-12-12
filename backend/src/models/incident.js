const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
    action: { type: String, required: true, trim: true },
    timestamp: { type: Date, default: Date.now }
});

const incidentSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    severity: { 
        type: String, 
        enum: ["low", "medium", "high", "critical"], 
        default: "medium" 
    },
    status: { 
        type: String, 
        enum: ["open", "investigating", "resolved"], 
        default: "open" 
    },
    owner: { type: String, trim: true, default: "Unassigned" },
    service: { type: String, trim: true, default: "General" },
    activityLog: { type: [activitySchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model("Incident", incidentSchema);
