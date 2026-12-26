const express = require("express");
const Recipient = require("../models/Recipient");
const { isSigned } = require("../services/tracking");

const router = express.Router();
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

// Mail systems can load the image by themselves right after sending, before anyone
// reads the email, so opens this early are not counted.
const AUTOMATIC_OPEN_MS = 20 * 1000;

// A status only moves forward: an open after a click changes nothing.
const record = (token, status, from, extra = {}) => Recipient
    .updateOne({ token, status: { $in: from }, ...extra }, { status })
    .catch((error) => console.error("Tracking failed:", error.message));

// Opened by people who have no MailPilot login.
router.get("/t/o/:token.gif", async (req, res) => {
    await record(req.params.token, "Opened", ["Sending", "Sent"],
        { sentAt: { $lte: new Date(Date.now() - AUTOMATIC_OPEN_MS) } });
    res.set({ "Content-Type": "image/gif", "Cache-Control": "no-store" }).send(PIXEL);
});

router.get("/t/c/:token", async (req, res) => {
    const { u: url, s: signature } = req.query;
    if (typeof url !== "string" || !isSigned(req.params.token, url, signature)) {
        return res.status(400).send("This link is not valid.");
    }
    // Still works after the campaign is deleted, because the link carries its address.
    await record(req.params.token, "Clicked", ["Sending", "Sent", "Opened"]);
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }).redirect(url);
});

module.exports = router;
