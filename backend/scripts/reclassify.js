// Re-sorts every saved email after the model changes, without calling Gmail,
// and brings the job tracker up to date.
//   node scripts/reclassify.js     (the ML service must be running)
require("../config/env");
const mongoose = require("mongoose");
const Email = require("../models/Email");
const User = require("../models/User");
const classifier = require("../services/classifier");
const refreshStats = require("../services/statsService");
const { syncApplications } = require("../services/applicationService");

async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const version = await classifier.modelVersion();
    for (const user of await User.find()) {
        const old = await Email.find({ userId: user._id, modelVersion: { $ne: version }, correctedAt: null })
            .select("from subject snippet").lean();
        for (let i = 0; i < old.length; i += 500) {
            const batch = await classifier.classify(old.slice(i, i + 500));
            await Email.bulkWrite(batch.map((e) => ({ updateOne: {
                filter: { _id: e._id, correctedAt: null },
                update: { $set: { category: e.category, modelVersion: e.modelVersion } }
            } })));
        }
        if (old.length) console.log(`${old.length} emails re-sorted:`, await refreshStats(user));
        await syncApplications(user._id);
    }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
