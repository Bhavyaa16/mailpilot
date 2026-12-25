const Email = require("../models/Email");
const EmailStats = require("../models/EmailStats");

// Counts every saved email, so the chart always matches the list below it.
module.exports = async function refreshStats(user, extra = {}) {
    const counts = await Email.aggregate([
        { $match: { userId: user._id } },
        { $group: { _id: "$category", n: { $sum: 1 } } }
    ]);
    const categories = Object.fromEntries(counts.map((c) => [c._id, c.n]));
    await EmailStats.updateOne({ email: user.email }, {
        categories, emailsAnalysed: counts.reduce((sum, c) => sum + c.n, 0), ...extra
    }, { upsert: true });
    return categories;
};
