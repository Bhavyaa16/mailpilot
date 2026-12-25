const Application = require("../models/Application");
const Email = require("../models/Email");
const { parseJobEmail } = require("./jobParser");

// LinkedIn's "your application was viewed" is often sorted as social_media.
const SOURCES = ["job", "social_media"];

async function sync(userId) {
    const cards = new Map((await Application.find({ userId })).map((c) => [c.key, c]));
    const used = [...cards.values()].flatMap((c) => c.emailIds);
    const emails = await Email.find({ userId, category: { $in: SOURCES }, gmailId: { $nin: used } })
        .sort({ receivedAt: 1 }).select("gmailId from subject snippet receivedAt createdAt").lean();

    for (const email of emails) {
        const found = parseJobEmail(email);
        if (!found) continue;
        const at = email.receivedAt ?? email.createdAt;
        let card = cards.get(found.key);
        if (!card) {
            card = new Application({ userId, ...found, statusAt: at });
            cards.set(found.key, card);
        } else if (at > card.statusAt && (card.hidden || found.status !== "applied")) {
            // Only newer emails count, so old ones never undo the user's own changes.
            card.set({ status: found.status, statusAt: at, hidden: false });
        }
        card.role ||= found.role;
        card.lastSubject = email.subject;
        card.emailIds.push(email.gmailId);
    }
    for (const card of cards.values()) if (card.isModified()) await card.save();
}

// One at a time per user, so a scan and a correction cannot create the same card.
const queues = new Map();
function syncApplications(userId) {
    const key = String(userId);
    const job = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(() => sync(userId));
    queues.set(key, job);
    const forget = () => { if (queues.get(key) === job) queues.delete(key); };
    job.then(forget, forget);
    return job;
}

// Called when the user says an email is not about a job after all.
async function forgetEmail(userId, gmailId) {
    await Application.deleteMany({ userId, emailIds: [gmailId], edited: false, hidden: false });
    await Application.updateMany({ userId }, { $pull: { emailIds: gmailId } });
}

module.exports = { syncApplications, forgetEmail, SOURCES };
