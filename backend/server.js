const env = require("./config/env");
require("./db");
const app = require("./app");

app.listen(env.port, () => console.log(`Server running on port ${env.port}`));
