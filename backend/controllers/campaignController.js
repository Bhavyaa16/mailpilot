
const Campaign = require("../models/Campaign");
const Recipient = require("../models/Recipient");
const parseCSV = require("../utils/parseCSV");
const validateEmails = require("../utils/validateEmails");
const { sendEmail } = require("../services/brevoService");


const createCampaign = async (req, res) => {

    try {

        const {
            campaignName,
            subject,
            htmlContent,
            recipients,
            userId
        } = req.body;

        const campaign = await Campaign.create({

            userId,

            campaignName,

            subject,

            htmlContent,

            totalRecipients: recipients.length

        });

        const recipientData = recipients.map((recipient) => {

            return {

                campaignId: campaign._id,

                name: recipient.name,

                email: recipient.email

            };

        });

        await Recipient.insertMany(recipientData);

        res.status(201).json({

            message: "Campaign created successfully.",

            campaignId: campaign._id,

            totalRecipients: recipients.length

        });

    }

    catch (error) {

        console.log(error);

        res.status(500).json({

            message: error.message

        });

    }

};
const uploadRecipients = async (req, res) => {

    try {

        if (!req.file) {

            return res.status(400).json({

                message: "No file uploaded."

            });

        }

        // Parse CSV
        const recipients = await parseCSV(req.file.path);

        // Validate emails
        const {

            validRecipients,

            invalidRecipients

        } = validateEmails(recipients);

        return res.status(200).json({

            message: "CSV processed successfully.",

            totalRows: recipients.length,

            validCount: validRecipients.length,

            invalidCount: invalidRecipients.length,

            validRecipients,

            invalidRecipients

        });

    }

    catch (error) {

        console.log(error);

        return res.status(500).json({

            message: error.message

        });

    }

};
const sendCampaign = async (req, res) => {

    try {

        const campaign = await Campaign.findById(
            req.params.campaignId
        );

        if (!campaign) {

            return res.status(404).json({

                message: "Campaign not found."

            });

        }

        const recipients = await Recipient.find({

            campaignId: campaign._id

        });

        let success = 0;

        for (const recipient of recipients) {

            const personalizedHTML =
                campaign.htmlContent.replace(
                    /{{name}}/g,
                    recipient.name
                );

            const response = await sendEmail({

    to: recipient.email,

    name: recipient.name,

    subject: campaign.subject,

    html: personalizedHTML

});
console.log("BREVO RESPONSE:");
console.log(response);
await Recipient.findByIdAndUpdate(

    recipient._id,

    {

        messageId:
            response.messageId ||
            response.message_id ||
            null,

        status: "Sent"

    }

);

success++;

        }
        await Campaign.findByIdAndUpdate(

    campaign._id,

    {

        status: "Sent"

    }

);

        res.json({

            message: "Campaign sent successfully.",

            sent: success

        });

    }

    catch (error) {

        console.log(error);

        res.status(500).json({

            message: error.message

        });

    }

};
const getCampaigns = async (req, res) => {

    try {

        const campaigns = await Campaign.find({

            userId: req.params.userId

        }).sort({

            createdAt: -1

        });

        res.json(campaigns);

    }

    catch (error) {

        console.log(error);

        res.status(500).json({

            message: error.message

        });

    }

};

const getCampaignAnalytics = async (req, res) => {

    try {

        const campaign = await Campaign.findById(req.params.id);

        if (!campaign) {

            return res.status(404).json({

                message: "Campaign not found"

            });

        }

        const openRate =
            campaign.delivered === 0
                ? 0
                : ((campaign.opened / campaign.delivered) * 100).toFixed(2);

        const clickRate =
            campaign.opened === 0
                ? 0
                : ((campaign.clicked / campaign.opened) * 100).toFixed(2);

        res.json({

            campaignName: campaign.campaignName,

            subject: campaign.subject,

            htmlContent: campaign.htmlContent,

            createdAt: campaign.createdAt,

            status: campaign.status,

            totalRecipients: campaign.totalRecipients,

            delivered: campaign.delivered,

            opened: campaign.opened,

            clicked: campaign.clicked,

            bounced: campaign.bounced,

            openRate,

            clickRate

        });

    }

    catch (error) {

        console.log(error);

        res.status(500).json({

            message: error.message

        });

    }

};

const deleteCampaign = async (req, res) => {

    try {

        await Campaign.findByIdAndDelete(req.params.id);

        res.json({
            message: "Campaign deleted"
        });

    } catch (err) {

        res.status(500).json({
            message: "Failed to delete campaign"
        });

    }

};
module.exports = {

    createCampaign,

    uploadRecipients,
    sendCampaign,
    getCampaigns,
    getCampaignAnalytics,
    deleteCampaign

};