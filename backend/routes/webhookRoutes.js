const express = require("express");
const env = require("../config/env");
const { safeEqual } = require("../lib/crypto");
const Recipient = require("../models/Recipient");
const { updateCampaignStats } = require("../services/campaignAnalytics");

const router = express.Router();

const EVENT_STATUS = {
    request: "Sent",
    delivered: "Delivered",
    opened: "Opened",
    unique_opened: "Opened",
    click: "Clicked",
    clicked: "Clicked",
    blocked: "Bounced",
    hard_bounce: "Bounced",
    soft_bounce: "Bounced",
    invalid_email: "Bounced"
};
const ORDER = ["Pending", "Sent", "Bounced", "Delivered", "Opened", "Clicked"];

// Brevo calls /brevo-webhook?token=<BREVO_WEBHOOK_TOKEN>
router.post("/brevo-webhook", async (req, res) => {
    if (!safeEqual(req.query.token, env.brevoWebhookToken)) {
        return res.status(401).send("Unauthorised");
    }
    const messageId = req.body?.["message-id"];
    const status = EVENT_STATUS[req.body?.event];
    if (typeof messageId !== "string" || !status) return res.send("Ignored");

    // Events can arrive late or out of order, so a status only moves forward.
    const recipient = await Recipient.findOneAndUpdate(
        { messageId, status: { $in: ORDER.slice(0, ORDER.indexOf(status)) } },
        { status }
    );
    if (recipient) await updateCampaignStats(recipient.campaignId);
    res.send("OK");
});

module.exports = router;
