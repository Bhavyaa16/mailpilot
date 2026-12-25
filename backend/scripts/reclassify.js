// Re-sorts every saved email after the model changes, without calling Gmail.
//   node scripts/reclassify.js     (the ML service must be running)
require("../config/env");
const mongoose = require("mongoose");
const Email = require("../models/Email");
const EmailStats = require("../models/EmailStats");
const User = require("../models/User");
const classifier = require("../services/classifier");

async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const version = await classifier.modelVersion();
    for (const user of await User.find()) {
        const old = await Email.find({ userId: user._id, modelVersion: { $ne: version } })
            .select("from subject snippet").lean();
        for (let i = 0; i < old.length; i += 500) {
            const batch = await classifier.classify(old.slice(i, i + 500));
            await Email.bulkWrite(batch.map((e) => ({ updateOne: {
                filter: { _id: e._id },
                update: { $set: { category: e.category, modelVersion: e.modelVersion } }
            } })));
        }
        if (!old.length) continue;
        const counts = await Email.aggregate([
            { $match: { userId: user._id } },
            { $group: { _id: "$category", n: { $sum: 1 } } }
        ]);
        const categories = Object.fromEntries(counts.map((c) => [c._id, c.n]));
        await EmailStats.updateOne({ email: user.email }, {
            categories, emailsAnalysed: counts.reduce((sum, c) => sum + c.n, 0), updatedAt: new Date()
        });
        console.log(`${old.length} emails re-sorted:`, categories);
    }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
