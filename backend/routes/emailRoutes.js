const express = require("express");
const requireAuth = require("../middleware/requireAuth");
const Email = require("../models/Email");
const EmailStats = require("../models/EmailStats");
const CATEGORIES = require("../lib/categories");
const gmailClient = require("../services/gmailClient");
const { startScan, getScan } = require("../services/scanService");
const { refreshStats, latestScan } = require("../services/statsService");

const router = express.Router();
const MAX_SCAN = 1000;
const PAGE_SIZE = 10;

const publicScan = ({ status, total, done, fetched, seconds, code, message }) =>
    ({ status, total, done, fetched, seconds, code, message });

router.get("/stats", requireAuth, async (req, res) => {
    res.json(await EmailStats.findOne({ email: req.user.email }).select("-gmailIds"));
});

// Starts in the background; the dashboard polls GET /emails/scan for progress.
router.post("/emails/scan", requireAuth, (req, res) => {
    const count = Number(req.body?.count);
    if (!Number.isInteger(count) || count < 1 || count > MAX_SCAN) {
        return res.status(400).json({ message: `Choose between 1 and ${MAX_SCAN} emails.` });
    }
    res.status(202).json(publicScan(startScan(req.user, count)));
});

router.get("/emails/scan", requireAuth, (req, res) => {
    res.json(publicScan(getScan(req.user._id)));
});

router.get("/emails", requireAuth, async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const filter = await latestScan(req.user);
    // One or more categories, separated by commas. Left out means all of them.
    if (typeof req.query.category === "string") {
        filter.category = { $in: req.query.category.split(",") };
    }
    const [emails, total] = await Promise.all([
        Email.find(filter).sort({ receivedAt: -1 })
            .skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE)
            .select("subject from snippet receivedAt category correctedAt").lean(),
        Email.countDocuments(filter)
    ]);
    res.json({ emails, total, page, pages: Math.ceil(total / PAGE_SIZE) });
});

router.get("/emails/:id/body", requireAuth, async (req, res) => {
    const email = await Email.findOne({ _id: req.params.id, userId: req.user._id }).select("gmailId").lean();
    if (!email) return res.status(404).json({ message: "Email not found" });
    try {
        res.json(await gmailClient.getBody(gmailClient.gmailFor(req.user), req.user, email.gmailId));
    } catch (error) {
        if (error.code === "GOOGLE_RECONNECT") {
            return res.status(409).json({ code: error.code, message: error.message });
        }
        const gone = (error.status ?? error.response?.status) === 404;
        res.status(gone ? 404 : 502).json({
            message: gone ? "This email is no longer in Gmail." : "Gmail did not answer. Please try again."
        });
    }
});

// "Wrong category?": the user's choice wins over the model from now on.
router.patch("/emails/:id/category", requireAuth, async (req, res) => {
    const category = req.body?.category;
    if (!CATEGORIES.includes(category)) return res.status(400).json({ message: "Unknown category." });
    const email = await Email.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { category, correctedAt: new Date() },
        { returnDocument: "after" }
    );
    if (!email) return res.status(404).json({ message: "Email not found" });
    await refreshStats(req.user);
    res.json({ _id: email._id, category, correctedAt: email.correctedAt });
});

module.exports = router;
