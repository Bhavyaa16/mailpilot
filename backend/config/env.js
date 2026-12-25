require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true });

const required = (name) => {
    const value = process.env[name];
    if (!value) throw new Error(`Missing ${name}. See backend/.env.example`);
    return value;
};

module.exports = {
    port: Number(process.env.PORT) || 5000,
    frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
    backendUrl: process.env.BACKEND_URL || "http://localhost:5000",
    mlUrl: process.env.ML_URL || "http://127.0.0.1:8000",
    isProduction: process.env.NODE_ENV === "production",
    // Google allows 6,000 quota units per user per minute; stay slightly under.
    gmailUnitsPerMinute: Number(process.env.GMAIL_UNITS_PER_MINUTE) || 5700,
    // Where the outside world can reach this server. Needed for open and click tracking.
    publicUrl: (process.env.PUBLIC_URL || "").replace(/\/+$/, ""),
    // Gmail blocks accounts that send more than 500 emails a day.
    dailySendLimit: Number(process.env.DAILY_SEND_LIMIT) || 400,
    sendDelayMs: Number(process.env.SEND_DELAY_MS ?? 1000),
    jwtSecret: required("JWT_SECRET"),
    encryptionKey: required("TOKEN_ENCRYPTION_KEY"),
    brevoWebhookToken: required("BREVO_WEBHOOK_TOKEN"),
    googleClientId: required("GOOGLE_CLIENT_ID"),
    googleClientSecret: required("GOOGLE_CLIENT_SECRET")
};
