// Writes invented emails for the categories a real inbox has too few of.
//   node scripts/generateExamples.js
// Used only to train the model, never to score it. Contains no private data.
const fs = require("fs");
const path = require("path");
require("../config/env");
const { sleep } = require("../services/rateLimiter");

const MODEL = process.env.GROQ_GENERATOR_MODEL || "openai/gpt-oss-20b";
const OUT = path.join(__dirname, "../../GmailClassifierML/synthetic.jsonl");

const TOPICS = {
    job: ["interview invitations and scheduling from company HR teams", "rejections after applying or interviewing",
        "confirmations that an application was received", "offer letters, onboarding and assessment or coding-test links",
        "recruiters reaching out, and job or internship alerts from hiring sites"],
    personal: ["friends making plans or chatting", "family news and requests",
        "classmates sharing notes or arranging a project", "teachers, mentors or colleagues writing one to one"],
    verify_code: ["one-time passwords for banks, shopping and apps", "email address verification for a new account",
        "password reset links", "confirming a login from a new device"],
    forum: ["replies in discussion threads and mailing lists", "community and Q&A site digests",
        "GitHub issue and pull request discussions", "college or hobby group posts"],
    spam: ["lottery, inheritance and crypto scams", "phishing pretending to be a bank, courier or tax office",
        "fake job or loan offers asking for a fee", "miracle health products and suspicious investment tips"],
    social_media: ["LinkedIn, Instagram, Facebook, X and Reddit activity notifications"],
    updates: ["order, delivery, bill and bank statement notices", "security alerts and policy changes"],
    promotions: ["discounts, newsletters and course adverts from many kinds of business"]
};

async function generate(category, topic) {
    const body = {
        model: MODEL, temperature: 1, reasoning_effort: "low", max_completion_tokens: 4500,
        messages: [{ role: "user", content:
            `Invent 25 realistic, varied emails of this kind: ${topic}. Recipient: a student in India. `
            + "Vary sender, tone, length and wording; include plain ones without obvious keywords. "
            + "Invent people and small companies. from looks like: Name <address@domain>. "
            + "snippet is the first 10 to 30 words of the body." }],
        response_format: { type: "json_schema", json_schema: { name: "emails", strict: true, schema: {
            type: "object", additionalProperties: false, required: ["emails"],
            properties: { emails: { type: "array", items: {
                type: "object", additionalProperties: false, required: ["from", "subject", "snippet"],
                properties: { from: { type: "string" }, subject: { type: "string" }, snippet: { type: "string" } }
            } } }
        } } }
    };
    for (let attempt = 0; attempt < 8; attempt++) {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await res.json();
        if (res.ok) {
            return JSON.parse(data.choices[0].message.content).emails.map((e) => ({ ...e, label: category }));
        }
        const wait = Number(res.headers.get("retry-after")) || 3;
        if (wait > 300) throw new Error("Groq's free limit is used up; run this again later.");
        if (res.status !== 429 && res.status < 500 && data.error?.code !== "json_validate_failed") {
            throw new Error(`Groq ${res.status}: ${data.error?.message}`);
        }
        await sleep(wait * 1000 + 500);
    }
    throw new Error(`Gave up on: ${topic}`);
}

async function main() {
    const seen = fs.existsSync(OUT)
        ? new Set(fs.readFileSync(OUT, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).topic)) : new Set();
    for (const [category, topics] of Object.entries(TOPICS)) {
        for (const topic of topics.filter((t) => !seen.has(t))) {
            const emails = await generate(category, topic);
            fs.appendFileSync(OUT, emails.map((e) => JSON.stringify({ ...e, topic }) + "\n").join(""));
            console.log(`${category}: ${emails.length} (${topic})`);
        }
    }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
