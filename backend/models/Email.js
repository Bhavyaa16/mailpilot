const mongoose = require("mongoose");

const emailSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    gmailId: { type: String, required: true },
    subject: { type: String, default: "" },
    from: { type: String, default: "" },
    snippet: { type: String, default: "" },
    receivedAt: Date,
    gmailLabels: { type: [String], default: [] },
    category: { type: String, required: true },
    // Lets us re-classify saved emails after the model is retrained.
    modelVersion: { type: String, required: true },
    // Set when the user fixes the category; the model never overrides it.
    correctedAt: Date
}, { timestamps: true });

emailSchema.index({ userId: 1, gmailId: 1 }, { unique: true });
emailSchema.index({ userId: 1, receivedAt: -1 });

module.exports = mongoose.model("Email", emailSchema);
