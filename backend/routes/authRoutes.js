const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcrypt");
const passport = require("passport");
const { rateLimit } = require("express-rate-limit");
require("../config/passport");

const env = require("../config/env");
const { safeEqual } = require("../lib/crypto");
const requireAuth = require("../middleware/requireAuth");
const tokens = require("../services/authTokens");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const Email = require("../models/Email");
const EmailStats = require("../models/EmailStats");
const Campaign = require("../models/Campaign");
const Recipient = require("../models/Recipient");

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Try again in 15 minutes." }
});

const publicUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    googleConnected: Boolean(user.googleId),
    canSend: Boolean(user.canSend)
});

// Accept only real strings, so a query object can't be smuggled in as an email.
const cleanEmail = (value) =>
    typeof value === "string" ? value.trim().toLowerCase() : "";

router.post("/register", loginLimiter, async (req, res) => {
    const { name, pass } = req.body ?? {};
    const email = cleanEmail(req.body?.email);

    if (typeof name !== "string" || !name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "Enter a name and a valid email." });
    }
    // bcrypt ignores everything after 72 bytes.
    if (typeof pass !== "string" || pass.length < 8 || Buffer.byteLength(pass) > 72) {
        return res.status(400).json({ message: "Password must be 8 to 72 characters." });
    }
    if (await User.findOne({ email })) {
        return res.status(400).json({ message: "Email already exists" });
    }

    const user = await User.create({
        name: name.trim(),
        email,
        password: await bcrypt.hash(pass, 10)
    });
    await tokens.startLogin(res, user._id);
    res.status(201).json({ message: "User registered successfully", user: publicUser(user) });
});

router.post("/login", loginLimiter, async (req, res) => {
    const email = cleanEmail(req.body?.email);
    const pass = req.body?.pass;
    const user = email && await User.findOne({ email });
    const ok = user?.password && typeof pass === "string"
        && await bcrypt.compare(pass, user.password);

    if (!ok) {
        return res.status(401).json({
            message: "Wrong email or password. If you joined with Google, use Continue With Google."
        });
    }
    await tokens.startLogin(res, user._id);
    res.json({ message: "Login Successful", user: publicUser(user) });
});

router.post("/auth/refresh", async (req, res) => {
    if (await tokens.rotate(res, req.cookies?.refresh_token)) return res.json({ ok: true });
    tokens.clearCookies(res);
    res.status(401).json({ message: "Please sign in again" });
});

// Under /auth because the refresh cookie is only sent there.
router.post("/auth/logout", async (req, res) => {
    await tokens.endLogin(res, req.cookies?.refresh_token);
    res.json({ ok: true });
});

router.get("/current-user", requireAuth, (req, res) => res.json(publicUser(req.user)));

router.delete("/delete-user", requireAuth, async (req, res) => {
    const userId = req.user._id;
    const campaignIds = await Campaign.find({ userId }).distinct("_id");
    await Recipient.deleteMany({ campaignId: { $in: campaignIds } });
    await Promise.all([
        Campaign.deleteMany({ userId }),
        Email.deleteMany({ userId }),
        EmailStats.deleteMany({ email: req.user.email }),
        RefreshToken.deleteMany({ userId })
    ]);
    await User.deleteOne({ _id: userId });
    tokens.clearCookies(res);
    res.json({ message: "Account Deleted Successfully" });
});

const stateCookie = {
    httpOnly: true, sameSite: "lax", secure: env.isProduction, path: "/auth/google"
};

router.get("/auth/google", async (req, res, next) => {
    // Proves the callback belongs to a sign-in started in this browser.
    // Only people who send campaigns are asked for permission to send.
    const toSend = req.query.send === "1";
    const state = crypto.randomBytes(16).toString("hex") + (toSend ? ".send" : "");
    const userId = toSend && tokens.readAccessToken(req.cookies?.access_token);
    const current = userId && await User.findById(userId).select("email");
    res.cookie("oauth_state", state, { ...stateCookie, maxAge: 10 * 60 * 1000 });
    passport.authenticate("google", {
        session: false,
        scope: ["profile", "email", "https://www.googleapis.com/auth/gmail.readonly",
            ...(toSend ? ["https://www.googleapis.com/auth/gmail.send"] : [])],
        includeGrantedScopes: true, // keep permissions given earlier
        loginHint: current?.email,
        accessType: "offline", // ask Google for a refresh token
        prompt: "consent",
        state
    })(req, res, next);
});

router.get("/auth/google/callback", (req, res, next) => {
    const failed = () => res.redirect(`${env.frontendUrl}/signin?error=google`);
    const matches = safeEqual(req.query.state, req.cookies?.oauth_state);
    res.clearCookie("oauth_state", stateCookie);
    if (!matches) return failed();

    passport.authenticate("google", { session: false }, async (error, user) => {
        try {
            if (error || !user) {
                if (error) console.error("Google sign-in failed:", error.message);
                return failed();
            }
            await tokens.startLogin(res, user._id);
            res.redirect(`${env.frontendUrl}/google-success${req.query.state.endsWith(".send") ? "?next=campaigns" : ""}`);
        } catch (err) {
            next(err);
        }
    })(req, res, next);
});

module.exports = router;
