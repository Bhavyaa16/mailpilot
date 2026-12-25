const mongoose = require("mongoose");

const recipientSchema = new mongoose.Schema({

    campaignId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Campaign",
        required: true
    },

    name: {
        type: String,
        trim: true,
        default: ""
    },

    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },

    // Secret code in this person's tracking links.
    token: String,

    sentAt: Date,

    messageId: {
        type: String,
        default: null
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Sending",
            "Sent",
            "Delivered",
            "Opened",
            "Clicked",
            "Bounced",
            "Failed"
        ],
        default: "Pending"
    }

}, {
    timestamps: true
});

recipientSchema.index({ campaignId: 1, status: 1 });
recipientSchema.index({ token: 1 }, { unique: true, partialFilterExpression: { token: { $type: "string" } } });

module.exports = mongoose.model("Recipient", recipientSchema);