const mongoose = require("mongoose");

// Only a hash is stored, so a database leak does not expose usable logins.
const refreshTokenSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    // Every token that descends from the same login shares a family.
    family: { type: String, required: true, index: true },
    usedAt: { type: Date, default: null },
    // MongoDB deletes the document once this date passes.
    expiresAt: { type: Date, required: true, expires: 0 }
});

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
