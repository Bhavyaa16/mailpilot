const express = require("express");

const router = express.Router();

const upload = require("../middleware/upload");


// const {

//     createCampaign,

//     uploadRecipients

// } = require("../controllers/campaignController");
// const {
//     createCampaign,
//     uploadRecipients,
//     sendCampaign
// } = require("../controllers/campaignController");
const {
    createCampaign,
    uploadRecipients,
    sendCampaign,
    getCampaigns,
    getCampaignAnalytics,
    deleteCampaign

} = require("../controllers/campaignController");

router.post(

    "/upload",

    upload.single("file"),

    uploadRecipients

);

router.post(

    "/create",

    createCampaign

);
router.post(
    "/send/:campaignId",
    sendCampaign
);
router.get(
    "/list/:userId",
    getCampaigns
);
router.get(
    "/analytics/:id",
    getCampaignAnalytics
);
router.delete(
    "/delete/:id",
    deleteCampaign
);
module.exports = router;