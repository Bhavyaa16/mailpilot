const Email = require("../models/Email");
const EmailStats = require("../models/EmailStats");

// Picks the emails of the user's latest scan. Older ones stay saved, so they
// need no new download. Before the first such scan, every saved email counts.
async function latestScan(user) {
    const stats = await EmailStats.findOne({ email: user.email }).select("gmailIds").lean();
    return { userId: user._id, ...(stats?.gmailIds && { gmailId: { $in: stats.gmailIds } }) };
}

// Counts the latest scan, so the chart always matches the list below it.
async function refreshStats(user, extra = {}) {
    const filter = extra.gmailIds
        ? { userId: user._id, gmailId: { $in: extra.gmailIds } }
        : await latestScan(user);
    const counts = await Email.aggregate([
        { $match: filter },
        { $group: { _id: "$category", n: { $sum: 1 } } }
    ]);
    const categories = Object.fromEntries(counts.map((c) => [c._id, c.n]));
    await EmailStats.updateOne({ email: user.email }, {
        categories, emailsAnalysed: counts.reduce((sum, c) => sum + c.n, 0), ...extra
    }, { upsert: true });
    return categories;
}

module.exports = { refreshStats, latestScan };
