// Saves "Wrong category?" corrections as training data, then run train.py.
//   node scripts/exportCorrections.js
// The file holds real emails, so it stays in the folder that Git ignores.
const fs = require("fs");
const path = require("path");
require("../config/env");
const mongoose = require("mongoose");
const Email = require("../models/Email");

const OUT = path.join(__dirname, "../../GmailClassifierML/data/corrections.jsonl");

async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const emails = await Email.find({ correctedAt: { $ne: null } }).lean();
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, emails.map((e) => JSON.stringify({
        id: `${e.userId}:${e.gmailId}`, from: e.from, subject: e.subject, snippet: e.snippet,
        gmailLabels: e.gmailLabels, label: e.category, source: "user"
    }) + "\n").join(""));
    console.log(`${emails.length} corrections saved`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
