const mongoose = require("mongoose");

const EmailStatsSchema =
    new mongoose.Schema({

        email: String,

        categories: {
            type: Object,
            default: {}
        },

        emailsAnalysed: {
            type: Number,
            default: 0
        },

        // The emails of the latest scan: the only ones the dashboard shows.
        gmailIds: {
            type: [String],
            default: undefined
        },

        updatedAt: {
            type: Date,
            default: Date.now
        }

    });

module.exports =
    mongoose.model(
        "EmailStats",
        EmailStatsSchema
    );