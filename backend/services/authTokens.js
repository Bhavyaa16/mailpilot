const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { sha256 } = require("../lib/crypto");
const RefreshToken = require("../models/RefreshToken");

const ACCESS_MS = 15 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
// Two browser tabs may refresh at the same moment; that is not theft.
const REUSE_GRACE_MS = 10 * 1000;

const cookieBase = { httpOnly: true, sameSite: "lax", secure: env.isProduction };
const accessCookie = { ...cookieBase, path: "/" };
const refreshCookie = { ...cookieBase, path: "/auth" };

async function issue(res, userId, family) {
    const access = jwt.sign({}, env.jwtSecret, {
        subject: String(userId),
        expiresIn: ACCESS_MS / 1000
    });
    const refresh = crypto.randomBytes(32).toString("base64url");

    await RefreshToken.create({
        userId,
        family,
        tokenHash: sha256(refresh),
        expiresAt: new Date(Date.now() + REFRESH_MS)
    });

    res.cookie("access_token", access, { ...accessCookie, maxAge: ACCESS_MS });
    res.cookie("refresh_token", refresh, { ...refreshCookie, maxAge: REFRESH_MS });
}

const startLogin = (res, userId) => issue(res, userId, crypto.randomUUID());

// Swaps a refresh token for a new pair. Each token works once: if an old one
// comes back later it was probably stolen, so that whole login is ended.
async function rotate(res, token) {
    if (typeof token !== "string" || !token) return false;
    const tokenHash = sha256(token);

    const fresh = await RefreshToken.findOneAndUpdate(
        { tokenHash, usedAt: null, expiresAt: { $gt: new Date() } },
        { usedAt: new Date() }
    );
    if (fresh) {
        await issue(res, fresh.userId, fresh.family);
        return true;
    }

    const used = await RefreshToken.findOne({ tokenHash, expiresAt: { $gt: new Date() } });
    if (!used) return false;
    if (Date.now() - used.usedAt.getTime() < REUSE_GRACE_MS) {
        await issue(res, used.userId, used.family);
        return true;
    }
    await RefreshToken.deleteMany({ family: used.family });
    return false;
}

async function endLogin(res, token) {
    if (typeof token === "string" && token) {
        const doc = await RefreshToken.findOne({ tokenHash: sha256(token) });
        if (doc) await RefreshToken.deleteMany({ family: doc.family });
    }
    clearCookies(res);
}

function clearCookies(res) {
    res.clearCookie("access_token", accessCookie);
    res.clearCookie("refresh_token", refreshCookie);
}

function readAccessToken(token) {
    try {
        return jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] }).sub;
    } catch {
        return null;
    }
}

module.exports = { startLogin, rotate, endLogin, clearCookies, readAccessToken };
