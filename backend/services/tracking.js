// Adds open and click tracking to a campaign email. Links are signed, so our
// redirect only ever goes to addresses that were in an email we sent.
const crypto = require("crypto");
const env = require("../config/env");
const { safeEqual } = require("../lib/crypto");

const sign = (token, url) => crypto.createHmac("sha256", env.jwtSecret)
    .update(`click\n${token}\n${url}`).digest("base64url");

const isSigned = (token, url, signature) => safeEqual(signature, sign(token, url));

const unescape = (text) => text.replace(/&amp;|&#38;/g, "&");

function addTracking(html, token) {
    if (!env.publicUrl) return html;
    const tracked = html.replace(/(<a\b[^>]*?\shref\s*=\s*)(["'])(https?:\/\/.*?)\2/gi, (_, start, quote, href) => {
        const url = unescape(href);
        const query = new URLSearchParams({ u: url, s: sign(token, url) });
        return `${start}${quote}${env.publicUrl}/t/c/${token}?${String(query).replace(/&/g, "&amp;")}${quote}`;
    });
    const pixel = `<img src="${env.publicUrl}/t/o/${token}.gif" width="1" height="1" alt="">`;
    const end = tracked.toLowerCase().lastIndexOf("</body>");
    return end < 0 ? tracked + pixel : tracked.slice(0, end) + pixel + tracked.slice(end);
}

module.exports = { addTracking, isSigned };
