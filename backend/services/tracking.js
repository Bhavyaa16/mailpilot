// Adds open and click tracking to a campaign email. Links are signed, so our
// redirect only ever goes to addresses that were in an email we sent.
const crypto = require("crypto");
const env = require("../config/env");
const { safeEqual } = require("../lib/crypto");

const sign = (token, url) => crypto.createHmac("sha256", env.jwtSecret)
    .update(`click\n${token}\n${url}`).digest("base64url");

const isSigned = (token, url, signature) => safeEqual(signature, sign(token, url));

const unescape = (text) => text.replace(/&amp;|&#38;/g, "&");

// Parts to leave alone: comments, whole links, page code, and every other tag.
const SKIP = /<!--[\s\S]*?-->|<(a|style|script|title|textarea)\b[\s\S]*?<\/\1\s*>|<[a-z/!](?:"[^"]*"|'[^']*'|[^"'>])*>|<[a-z/!][^>]*>/;
// An address typed as plain text. It ends at a space, a quote or a bracket.
const ADDRESS = /(?<![\w@.-])(?:https?:\/\/|www\.)(?:[^\s<>"'&]|&(?!(?:lt|gt|quot|apos|nbsp|#(?!38;)\d+);))+/;
const SKIP_OR_ADDRESS = new RegExp(`${SKIP.source}|(${ADDRESS.source})`, "gi");

// Email apps make a pasted address clickable by themselves, which we could not
// count, so it becomes a real link before we add tracking.
const linkAddresses = (html) => html.replace(SKIP_OR_ADDRESS, (match, _tag, address) => {
    if (!address) return match;
    // A full stop or bracket after the address is not part of it.
    const text = address.replace(address.includes("(") ? /[.,!?:]+$/ : /[.,!?:)\]]+$/, "");
    const href = /^www\./i.test(text) ? `https://${text}` : text;
    return `<a href="${href}">${text}</a>${address.slice(text.length)}`;
});

function addTracking(html, token) {
    if (!env.publicUrl) return html;
    const tracked = linkAddresses(html).replace(/(<a\b[^>]*?\shref\s*=\s*)(["'])(https?:\/\/.*?)\2/gi, (_, start, quote, href) => {
        const url = unescape(href);
        const query = new URLSearchParams({ u: url, s: sign(token, url) });
        return `${start}${quote}${env.publicUrl}/t/c/${token}?${String(query).replace(/&/g, "&amp;")}${quote}`;
    });
    const pixel = `<img src="${env.publicUrl}/t/o/${token}.gif" width="1" height="1" alt="">`;
    const end = tracked.toLowerCase().lastIndexOf("</body>");
    return end < 0 ? tracked + pixel : tracked.slice(0, end) + pixel + tracked.slice(end);
}

module.exports = { addTracking, isSigned };
