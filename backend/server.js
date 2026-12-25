const env = require("./config/env");
require("./db");
const app = require("./app");
const { recoverInterrupted } = require("./services/campaignSender");

recoverInterrupted().catch((error) => console.error("Could not check unfinished campaigns:", error.message));

app.listen(env.port, () => console.log(`Server running on port ${env.port}`));
