const User = require("../models/User");
const { readAccessToken } = require("../services/authTokens");

module.exports = async function requireAuth(req, res, next) {
    const userId = readAccessToken(req.cookies?.access_token);
    const user = userId && await User.findById(userId);
    if (!user) return res.status(401).json({ message: "Not logged in" });
    req.user = user;
    next();
};
