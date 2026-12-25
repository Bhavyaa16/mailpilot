const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const env = require("./config/env");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", "loopback"); // ngrok forwards from this machine

app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.use(require("./routes/webhookRoutes"));

// Login cookies are sent automatically, so refuse changes requested by other sites.
app.use((req, res, next) => {
    const safe = ["GET", "HEAD", "OPTIONS"].includes(req.method);
    if (!safe && req.headers.origin && req.headers.origin !== env.frontendUrl) {
        return res.status(403).json({ message: "Request blocked" });
    }
    next();
});

app.use(require("./routes/authRoutes"));
app.use(require("./routes/emailRoutes"));
app.use("/campaign", require("./middleware/requireAuth"), require("./routes/campaignRoutes"));
app.use("/applications", require("./middleware/requireAuth"), require("./routes/applicationRoutes"));

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.name === "MulterError" ? 400
        : error.name === "CastError" ? 404
        : error.status ?? 500;
    if (status >= 500) console.error(error.message);
    res.status(status).json({ message: status >= 500 ? "Something went wrong" : error.message });
});

module.exports = app;
