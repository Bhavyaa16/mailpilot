const express = require("express");
const upload = require("../middleware/upload");
const campaigns = require("../controllers/campaignController");

// app.js puts requireAuth in front of every route here.
const router = express.Router();

router.post("/upload", upload.single("file"), campaigns.uploadRecipients);
router.post("/create", campaigns.createCampaign);
router.post("/send/:campaignId", campaigns.sendCampaign);
router.get("/list", campaigns.getCampaigns);
router.get("/analytics/:id", campaigns.getCampaignAnalytics);
router.delete("/delete/:id", campaigns.deleteCampaign);

module.exports = router;
