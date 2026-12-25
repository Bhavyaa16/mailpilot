const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const env = require("./config/env");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", "loopback"); // ngrok forwards from this machine

// A tunnel such as ngrok makes this server public, but only tracking links need
// to be reachable that way. Login and saved emails stay on this machine.
const hostOf = (url) => (url ? new URL(url).hostname : "");
const tunnelHost = hostOf(env.publicUrl);
app.use((req, res, next) => {
    const viaTunnel = tunnelHost && tunnelHost !== hostOf(env.backendUrl) && req.hostname === tunnelHost;
    if (viaTunnel && !/^\/(t\/|brevo-webhook)/.test(req.path)) return res.sendStatus(404);
    next();
});

app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.use(require("./routes/webhookRoutes"));
app.use(require("./routes/trackingRoutes"));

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

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.name === "MulterError" ? 400
        : error.name === "CastError" ? 404
        : error.status ?? 500;
    if (status >= 500) console.error(error.message);
    res.status(status).json({ message: status >= 500 ? "Something went wrong" : error.message });
});

module.exports = app;
