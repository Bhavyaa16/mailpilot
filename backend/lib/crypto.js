const crypto = require("crypto");
const env = require("../config/env");

const key = Buffer.from(env.encryptionKey, "hex");
if (key.length !== 32) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be 64 hex characters");
}

const PREFIX = "v1:";

// AES-256-GCM: keeps the value secret and detects tampering.
function encrypt(text) {
    if (!text) return null;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

// Returns null for anything unreadable (including tokens saved before
// encryption was added), so the user is simply asked to reconnect Google.
function decrypt(value) {
    if (!value?.startsWith(PREFIX)) return null;
    try {
        const raw = Buffer.from(value.slice(PREFIX.length), "base64");
        const decipher = crypto.createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
        decipher.setAuthTag(raw.subarray(12, 28));
        return decipher.update(raw.subarray(28), undefined, "utf8") + decipher.final("utf8");
    } catch {
        return null;
    }
}

const sha256 = (text) => crypto.createHash("sha256").update(text).digest("hex");

function safeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    return crypto.timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}

module.exports = { encrypt, decrypt, sha256, safeEqual };
