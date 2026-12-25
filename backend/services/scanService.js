const Email = require("../models/Email");
const EmailStats = require("../models/EmailStats");
const gmailClient = require("./gmailClient");
const classifier = require("./classifier");

const BATCH = 50;
const PARALLEL = 10;

// One scan per user, kept in memory: enough for a single server process.
const scans = new Map();
const getScan = (userId) => scans.get(String(userId)) ?? { status: "idle" };

async function mapParallel(items, limit, fn) {
    const results = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const i = next++;
            results[i] = await fn(items[i]);
        }
    }));
    return results;
}

const save = (userId, emails) => emails.length && Email.bulkWrite(emails.map((e) => ({
    updateOne: {
        filter: { userId, gmailId: e.gmailId },
        update: { $set: { ...e, userId } },
        upsert: true
    }
})));

function* chunks(items, size) {
    for (let i = 0; i < items.length; i += size) yield items.slice(i, i + size);
}

async function run(user, count, scan) {
    const version = await classifier.modelVersion();
    const gmail = gmailClient.gmailFor(user);
    const ids = await gmailClient.listMessageIds(gmail, user, count);

    const saved = await Email.find({ userId: user._id, gmailId: { $in: ids } })
        .select("gmailId from subject snippet modelVersion -_id").lean();
    const savedIds = new Set(saved.map((e) => e.gmailId));
    const missing = ids.filter((id) => !savedIds.has(id));
    const outdated = saved.filter((e) => e.modelVersion !== version);

    scan.total = ids.length;
    scan.fetched = 0;
    scan.done = saved.length - outdated.length;

    // Saved by an older model: classify again without going back to Gmail.
    for (const batch of chunks(outdated, 500)) {
        await save(user._id, await classifier.classify(batch));
        scan.done += batch.length;
    }

    for (const batch of chunks(missing, BATCH)) {
        const emails = await mapParallel(batch, PARALLEL,
            (id) => gmailClient.getMessage(gmail, user, id));
        await save(user._id, await classifier.classify(emails.filter(Boolean)));
        scan.fetched += batch.length;
        scan.done += batch.length;
    }

    const counts = await Email.aggregate([
        { $match: { userId: user._id, gmailId: { $in: ids } } },
        { $group: { _id: "$category", n: { $sum: 1 } } }
    ]);
    await EmailStats.findOneAndUpdate(
        { email: user.email },
        {
            categories: Object.fromEntries(counts.map((c) => [c._id, c.n])),
            emailsAnalysed: counts.reduce((sum, c) => sum + c.n, 0),
            updatedAt: new Date()
        },
        { upsert: true }
    );
}

function startScan(user, count) {
    const key = String(user._id);
    if (scans.get(key)?.status === "running") return scans.get(key);

    const scan = { status: "running", total: count, done: 0, fetched: 0, startedAt: Date.now() };
    scans.set(key, scan);
    scan.finished = run(user, count, scan).then(
        () => { scan.status = "done"; },
        (error) => {
            console.error("Scan failed:", error.message);
            scan.status = "failed";
            scan.code = error.code;
            scan.message = error.code === "GOOGLE_RECONNECT"
                ? error.message
                : error.code === "ECONNREFUSED"
                    ? "The ML service is not running."
                    : "The scan failed. Please try again.";
        }
    ).finally(() => { scan.seconds = Math.round((Date.now() - scan.startedAt) / 100) / 10; });
    return scan;
}

module.exports = { startScan, getScan };
