const { google } = require("googleapis");
const env = require("../config/env");
const { encrypt, decrypt } = require("../lib/crypto");
const User = require("../models/User");
const { RateLimiter, sleep } = require("./rateLimiter");

// Google's published costs in quota units.
const LIST_COST = 5;
const GET_COST = 20; // metadata format
const GET_FULL_COST = 60;
const SEND_COST = 100;

const limiters = new Map();
function limiterFor(userId) {
    const id = String(userId);
    if (!limiters.has(id)) limiters.set(id, new RateLimiter(env.gmailUnitsPerMinute));
    return limiters.get(id);
}

class ReconnectGoogleError extends Error {
    constructor() {
        super("Your Google connection has expired. Please sign in with Google again.");
        this.code = "GOOGLE_RECONNECT";
    }
}

function gmailFor(user) {
    const refreshToken = decrypt(user.refreshToken);
    if (!refreshToken) throw new ReconnectGoogleError();

    const auth = new google.auth.OAuth2(env.googleClientId, env.googleClientSecret);
    auth.setCredentials({ refresh_token: refreshToken });
    // Google may replace the refresh token; keep the newest one.
    auth.on("tokens", (t) => {
        if (!t.refresh_token) return;
        User.updateOne({ _id: user._id }, { refreshToken: encrypt(t.refresh_token) })
            .catch((e) => console.error("Could not save Google token:", e.message));
    });
    return google.gmail({ version: "v1", auth });
}

function isRateLimit(error) {
    const status = error.status ?? error.response?.status;
    const reason = error.response?.data?.error?.errors?.[0]?.reason ?? "";
    return status === 429 || (status === 403 && /rateLimitExceeded/i.test(reason));
}

async function call(user, cost, fn, { retryServerErrors = true } = {}) {
    for (let attempt = 0; ; attempt++) {
        await limiterFor(user._id).take(cost);
        try {
            return await fn();
        } catch (error) {
            const status = error.status ?? error.response?.status;
            if (status === 401 || error.response?.data?.error === "invalid_grant") {
                throw new ReconnectGoogleError();
            }
            const retryable = isRateLimit(error) || (retryServerErrors && status >= 500);
            if (!retryable || attempt >= 5) throw error;
            await sleep(Math.min(2 ** attempt * 1000 + Math.random() * 1000, 32_000));
        }
    }
}

// Newest message ids. Gmail returns at most 500 per page, so keep paging.
async function listMessageIds(gmail, user, count, filter = {}) {
    const ids = [];
    let pageToken;
    do {
        const { data } = await call(user, LIST_COST, () => gmail.users.messages.list({
            ...filter,
            userId: "me",
            maxResults: Math.min(500, count - ids.length),
            pageToken
        }));
        ids.push(...(data.messages ?? []).map((m) => m.id));
        pageToken = data.nextPageToken;
    } while (pageToken && ids.length < count);
    return ids.slice(0, count);
}

async function getMessage(gmail, user, id) {
    let data;
    try {
        ({ data } = await call(user, GET_COST, () => gmail.users.messages.get({
            userId: "me",
            id,
            format: "metadata",
            metadataHeaders: ["Subject", "From"]
        })));
    } catch (error) {
        // Deleted between listing and fetching: skip it.
        if ((error.status ?? error.response?.status) === 404) return null;
        throw error;
    }
    const header = (name) =>
        data.payload?.headers?.find((h) => h.name.toLowerCase() === name)?.value ?? "";
    return {
        gmailId: data.id,
        subject: header("subject"),
        from: header("from"),
        snippet: data.snippet ?? "",
        receivedAt: new Date(Number(data.internalDate)),
        gmailLabels: data.labelIds ?? []
    };
}

// The full text of one email. Returned to the reader and never saved.
async function getBody(gmail, user, id) {
    const { data } = await call(user, GET_FULL_COST, () =>
        gmail.users.messages.get({ userId: "me", id, format: "full" }));
    const found = { html: "", text: "" };
    const visit = (part) => {
        const kind = { "text/html": "html", "text/plain": "text" }[part?.mimeType];
        if (kind && !part.filename && part.body?.data) {
            found[kind] ||= Buffer.from(part.body.data, "base64url").toString("utf8");
        }
        part?.parts?.forEach(visit);
    };
    visit(data.payload);
    return found;
}

const withCode = (error, code) => Object.assign(new Error(error.message), { code });

// Sends one ready-made email from the user's own address and returns its id.
async function sendMessage(gmail, user, raw) {
    try {
        // After a server error Gmail may have sent it, so trying again risks a duplicate.
        const { data } = await call(user, SEND_COST, () =>
            gmail.users.messages.send({ userId: "me", requestBody: { raw } }), { retryServerErrors: false });
        return data.id;
    } catch (error) {
        const status = error.status ?? error.response?.status;
        if (isRateLimit(error)) throw withCode(error, "GMAIL_LIMIT");
        if (status === 403) throw withCode(error, "GOOGLE_SEND_PERMISSION");
        if (status === 400) throw withCode(error, "GMAIL_REFUSED");
        throw error;
    }
}

module.exports = { gmailFor, listMessageIds, getMessage, getBody, sendMessage, ReconnectGoogleError };
