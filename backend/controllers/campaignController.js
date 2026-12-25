const path = require("path");
const Campaign = require("../models/Campaign");
const Recipient = require("../models/Recipient");
const parseCSV = require("../utils/parseCSV");
const parseExcel = require("../utils/parseExcel");
const validateEmails = require("../utils/validateEmails");
const { sendEmail } = require("../services/brevoService");

const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const personalise = (html, recipient) => html.replace(
    /{{\s*(name|email)\s*}}/g,
    (_, field) => escapeHtml(recipient[field])
);

// Every lookup includes the owner, so one user can never reach another's data.
const ownCampaign = (req, id) => Campaign.findOne({ _id: id, userId: req.user._id });

const createCampaign = async (req, res) => {
    const { campaignName, subject, htmlContent, recipients } = req.body ?? {};
    if (![campaignName, subject, htmlContent].every((v) => typeof v === "string" && v.trim())) {
        return res.status(400).json({ message: "Name, subject and content are required." });
    }
    // Checked again here because the browser could send anything.
    const { validRecipients } = validateEmails(
        (Array.isArray(recipients) ? recipients : []).map((r) => ({
            name: String(r?.name ?? ""), email: String(r?.email ?? "")
        }))
    );
    if (!validRecipients.length) {
        return res.status(400).json({ message: "Add at least one valid recipient." });
    }

    const campaign = await Campaign.create({
        userId: req.user._id,
        campaignName,
        subject,
        htmlContent,
        totalRecipients: validRecipients.length
    });
    await Recipient.insertMany(validRecipients.map((r) => ({ ...r, campaignId: campaign._id })));

    res.status(201).json({
        message: "Campaign created successfully.",
        campaignId: campaign._id,
        totalRecipients: validRecipients.length
    });
};

const uploadRecipients = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "No file uploaded." });

    const isCSV = path.extname(req.file.originalname).toLowerCase() === ".csv";
    let recipients;
    try {
        recipients = await (isCSV ? parseCSV : parseExcel)(req.file.buffer);
    } catch {
        return res.status(400).json({ message: "Could not read that file." });
    }
    const { validRecipients, invalidRecipients, duplicateRecipients } = validateEmails(recipients);

    res.json({
        message: "File processed successfully.",
        totalRows: recipients.length,
        validCount: validRecipients.length,
        invalidCount: invalidRecipients.length,
        duplicateCount: duplicateRecipients.length,
        validRecipients,
        invalidRecipients
    });
};

const sendCampaign = async (req, res) => {
    // Claiming it in one step stops a double click sending everything twice.
    const campaign = await Campaign.findOneAndUpdate(
        { _id: req.params.campaignId, userId: req.user._id, status: "Draft" },
        { status: "Sending" }
    );
    if (!campaign) {
        const exists = await ownCampaign(req, req.params.campaignId);
        return exists
            ? res.status(409).json({ message: "This campaign was already sent." })
            : res.status(404).json({ message: "Campaign not found." });
    }

    const recipients = await Recipient.find({ campaignId: campaign._id, status: "Pending" });
    let sent = 0;
    let failed = 0;
    for (const recipient of recipients) {
        try {
            const response = await sendEmail({
                to: recipient.email,
                name: recipient.name,
                subject: campaign.subject,
                html: personalise(campaign.htmlContent, recipient)
            });
            await Recipient.updateOne(
                { _id: recipient._id },
                { messageId: response.messageId ?? null, status: "Sent" }
            );
            sent++;
        } catch {
            failed++;
        }
    }

    // Anyone who failed is still Pending, so Send can be pressed again for them.
    await Campaign.updateOne({ _id: campaign._id }, { status: failed ? "Draft" : "Sent" });
    if (failed) {
        return res.status(502).json({
            message: `Sent ${sent}, failed ${failed}. Press Send again to retry the failed ones.`,
            sent, failed
        });
    }
    res.json({ message: "Campaign sent successfully.", sent });
};

const getCampaigns = async (req, res) => {
    res.json(await Campaign.find({ userId: req.user._id }).sort({ createdAt: -1 }));
};

const percent = (part, whole) => (whole ? ((part / whole) * 100).toFixed(2) : 0);

const getCampaignAnalytics = async (req, res) => {
    const campaign = await ownCampaign(req, req.params.id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });

    const { campaignName, subject, htmlContent, createdAt, status, totalRecipients,
        delivered, opened, clicked, bounced } = campaign;
    res.json({
        campaignName, subject, htmlContent, createdAt, status, totalRecipients,
        delivered, opened, clicked, bounced,
        openRate: percent(opened, delivered),
        clickRate: percent(clicked, opened)
    });
};

const deleteCampaign = async (req, res) => {
    const campaign = await ownCampaign(req, req.params.id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    await Recipient.deleteMany({ campaignId: campaign._id });
    await campaign.deleteOne();
    res.json({ message: "Campaign deleted" });
};

module.exports = {
    createCampaign, uploadRecipients, sendCampaign,
    getCampaigns, getCampaignAnalytics, deleteCampaign
};
