const crypto = require("crypto");
const MailComposer = require("nodemailer/lib/mail-composer");
const env = require("../config/env");
const Campaign = require("../models/Campaign");
const Recipient = require("../models/Recipient");
const User = require("../models/User");
const gmailClient = require("./gmailClient");
const { addTracking } = require("./tracking");
const { sleep } = require("./rateLimiter");

const DAY = 24 * 60 * 60 * 1000;

const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const personalise = (html, recipient) => html.replace(
    /{{\s*(name|email)\s*}}/g,
    (_, field) => escapeHtml(recipient[field])
);

// Gmail fills in the From address with the account that is sending.
async function buildEmail(campaign, recipient, token) {
    const message = await new MailComposer({
        to: { name: recipient.name, address: recipient.email },
        subject: campaign.subject,
        html: addTracking(personalise(campaign.htmlContent, recipient), token)
    }).compile().build();
    return message.toString("base64url");
}

async function sentToday(userId) {
    const campaignIds = await Campaign.find({ userId }).distinct("_id");
    return Recipient.countDocuments({
        campaignId: { $in: campaignIds }, sentAt: { $gt: new Date(Date.now() - DAY) }
    });
}

const PAUSE_NOTES = {
    GOOGLE_SEND_PERMISSION: "Allow MailPilot to send email, then press Continue.",
    GOOGLE_RECONNECT: "Sign in with Google again, then press Continue.",
    GMAIL_LIMIT: "Gmail's sending limit was reached. Press Continue tomorrow."
};

async function run(user, campaign) {
    const pause = (note) => Campaign.updateOne({ _id: campaign._id }, { status: "Paused", note });
    const gmail = gmailClient.gmailFor(user);
    let left = env.dailySendLimit - await sentToday(user._id);

    for (;;) {
        // Checked every time, so deleting a campaign also stops it.
        if (!await Campaign.exists({ _id: campaign._id, status: "Sending" })) return;
        if (left <= 0 && await Recipient.exists({ campaignId: campaign._id, status: "Pending" })) {
            return pause(`You can send ${env.dailySendLimit} emails a day. Press Continue tomorrow.`);
        }
        // Marked before sending: if we crash now, this person is never emailed twice.
        const token = crypto.randomBytes(16).toString("hex");
        const recipient = await Recipient.findOneAndUpdate(
            { campaignId: campaign._id, status: "Pending" },
            { status: "Sending", token }
        );
        if (!recipient) return Campaign.updateOne({ _id: campaign._id }, { status: "Sent", note: "" });

        try {
            const messageId = await gmailClient.sendMessage(gmail, user, await buildEmail(campaign, recipient, token));
            await Recipient.updateOne({ _id: recipient._id }, { messageId, sentAt: new Date() });
            // Leave the status alone if the email was already opened.
            await Recipient.updateOne({ _id: recipient._id, status: "Sending" }, { status: "Sent" });
            left--;
        } catch (error) {
            const notSent = PAUSE_NOTES[error.code];
            await Recipient.updateOne({ _id: recipient._id }, { status: notSent ? "Pending" : "Failed" });
            if (error.code === "GOOGLE_SEND_PERMISSION") await User.updateOne({ _id: user._id }, { canSend: false });
            if (notSent) return pause(notSent);
            console.error("Campaign email failed:", error.message);
            // Gmail refused this one address, so the others can go on.
            if (error.code !== "GMAIL_REFUSED") {
                return pause("Gmail did not answer. One email may not have been sent. Press Continue for the rest.");
            }
        }
        await sleep(env.sendDelayMs);
    }
}

// One campaign at a time per user, so the daily limit is counted correctly.
const running = new Map();

async function startSending(user, campaignId) {
    const key = String(user._id);
    if (running.has(key)) return { status: 409, message: "Wait for the current campaign to finish first." };
    running.set(key, null);
    let campaign;
    try {
        campaign = await Campaign.findOneAndUpdate(
            { _id: campaignId, userId: user._id, status: { $in: ["Draft", "Paused"] } },
            { status: "Sending", note: "", tracked: Boolean(env.publicUrl) }
        );
    } finally {
        if (!campaign) running.delete(key);
    }
    if (!campaign) return { status: 409, message: "This campaign was already sent." };

    const job = run(user, campaign).catch(async (error) => {
        console.error("Campaign stopped:", error.message);
        await Campaign.updateOne({ _id: campaign._id, status: "Sending" }, {
            status: "Paused", note: PAUSE_NOTES[error.code] ?? "Something went wrong. Press Continue to try again."
        }).catch(() => {});
    }).finally(() => running.delete(key));
    running.set(key, job);
    return { status: 202, message: "Sending started." };
}

const whenFinished = (userId) => running.get(String(userId));

// After a restart nothing is really sending. Someone caught mid-send may already
// have the email, so they count as failed rather than getting it twice.
async function recoverInterrupted() {
    await Recipient.updateMany({ status: "Sending" }, { status: "Failed" });
    await Campaign.updateMany({ status: "Sending" }, {
        status: "Paused", note: "MailPilot was restarted. Press Continue to send the rest."
    });
}

module.exports = { startSending, whenFinished, recoverInterrupted };
