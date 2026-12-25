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