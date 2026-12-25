const mongoose = require("mongoose");

const campaignSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    campaignName: {
        type: String,
        required: true,
        trim: true
    },

    subject: {
        type: String,
        required: true,
        trim: true
    },

    htmlContent: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["Draft", "Scheduled", "Sending", "Paused", "Completed", "Sent"],
        default: "Draft"
    },

    // Why a paused campaign stopped.
    note: {
        type: String,
        default: ""
    },

    // False when sent without a public address: opens and clicks are unknown.
    tracked: {
        type: Boolean,
        default: true
    },

    totalRecipients: {
        type: Number,
        default: 0
    },

    delivered: {
        type: Number,
        default: 0
    },

    opened: {
        type: Number,
        default: 0
    },

    clicked: {
        type: Number,
        default: 0
    },

    bounced: {
        type: Number,
        default: 0
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Campaign", campaignSchema);