const path = require("path");
const Campaign = require("../models/Campaign");
const Recipient = require("../models/Recipient");
const parseCSV = require("../utils/parseCSV");
const parseExcel = require("../utils/parseExcel");
const validateEmails = require("../utils/validateEmails");
const { startSending } = require("../services/campaignSender");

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
    const campaign = await ownCampaign(req, req.params.campaignId);
    if (!campaign) return res.status(404).json({ message: "Campaign not found." });
    if (!req.user.canSend) {
        return res.status(409).json({
            code: "GOOGLE_SEND_PERMISSION",
            message: "Allow MailPilot to send email from your Gmail first."
        });
    }
    const { status, message } = await startSending(req.user, campaign._id);
    res.status(status).json({ message });
};

// Counted from the recipients. Someone who clicked has also opened, and everyone
// who opened was sent the email. Delivered and Bounced are from older campaigns.
const SENT = ["Sent", "Delivered", "Opened", "Clicked"];
const COUNTS = { sent: SENT, opened: ["Opened", "Clicked"], clicked: ["Clicked"], failed: ["Failed", "Bounced"] };

async function withCounts(campaigns) {
    const rows = await Recipient.aggregate([
        { $match: { campaignId: { $in: campaigns.map((c) => c._id) } } },
        { $group: { _id: { id: "$campaignId", status: "$status" }, n: { $sum: 1 } } }
    ]);
    return campaigns.map((c) => {
        const { _id, campaignName, subject, status, note, tracked, totalRecipients, createdAt } = c;
        const count = (statuses) => rows
            .filter((r) => String(r._id.id) === String(_id) && statuses.includes(r._id.status))
            .reduce((sum, r) => sum + r.n, 0);
        return {
            _id, campaignName, subject, status, note, tracked, totalRecipients, createdAt,
            ...Object.fromEntries(Object.entries(COUNTS).map(([name, statuses]) => [name, count(statuses)]))
        };
    });
}

const getCampaigns = async (req, res) => {
    res.json(await withCounts(await Campaign.find({ userId: req.user._id }).sort({ createdAt: -1 })));
};

const getCampaignAnalytics = async (req, res) => {
    const campaign = await ownCampaign(req, req.params.id);
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const [[counts], recipients] = await Promise.all([
        withCounts([campaign]),
        Recipient.find({ campaignId: campaign._id }).sort({ _id: 1 }).select("name email status sentAt").lean()
    ]);
    res.json({ ...counts, htmlContent: campaign.htmlContent, recipients });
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
