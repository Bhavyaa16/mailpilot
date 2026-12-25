const mongoose = require("mongoose");

const STATUSES = ["applied", "test", "interview", "offer", "rejected"];

const applicationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Matches new emails to this card, even if the user renames the company.
    key: { type: String, required: true },
    company: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, default: "", trim: true, maxlength: 120 },
    status: { type: String, enum: STATUSES, required: true },
    statusAt: { type: Date, required: true },
    emailIds: { type: [String], default: [] },
    lastSubject: { type: String, default: "" },
    edited: { type: Boolean, default: false },
    // Removed cards are kept hidden so the same emails do not bring them back.
    hidden: { type: Boolean, default: false }
}, { timestamps: true });

applicationSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("Application", applicationSchema);
module.exports.STATUSES = STATUSES;
