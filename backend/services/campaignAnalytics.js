const Campaign = require("../models/Campaign");
const Recipient = require("../models/Recipient");

const updateCampaignStats = async (campaignId) => {

    const recipients = await Recipient.find({

        campaignId

    });

    const stats = {

        delivered: 0,

        opened: 0,

        clicked: 0,

        bounced: 0

    };

    recipients.forEach((recipient) => {

    switch (recipient.status) {

        case "Delivered":
            stats.delivered++;
            break;

        case "Opened":
            stats.delivered++;
            stats.opened++;
            break;

        case "Clicked":
            stats.delivered++;
            stats.opened++;
            stats.clicked++;
            break;

        case "Bounced":
            stats.bounced++;
            break;

    }

});

    await Campaign.findByIdAndUpdate(

        campaignId,

        {

            delivered: stats.delivered,

            opened: stats.opened,

            clicked: stats.clicked,

            bounced: stats.bounced

        }

    );

};

module.exports = {

    updateCampaignStats

};