const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
    name: String,
    email: {
        type: String,
        unique: true
    },
    password: String,
    googleId: {
        type: String,
        default: null
    },
    accessToken: String,
    refreshToken: String
});

module.exports = mongoose.model("User", UserSchema);