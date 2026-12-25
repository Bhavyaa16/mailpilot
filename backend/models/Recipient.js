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

    messageId: {
        type: String,
        default: null
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Sent",
            "Delivered",
            "Opened",
            "Clicked",
            "Bounced"
        ],
        default: "Pending"
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Recipient", recipientSchema);