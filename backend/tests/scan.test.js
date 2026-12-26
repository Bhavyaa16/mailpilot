jest.mock("../services/gmailClient");
jest.mock("../services/classifier");
const request = require("supertest");
const gmail = require("../services/gmailClient");
const classifier = require("../services/classifier");
const app = require("../app");
const useDatabase = require("./db");
const Email = require("../models/Email");
const { getScan } = require("../services/scanService");
const { RateLimiter } = require("../services/rateLimiter");

useDatabase();

let version;
let inbox;
beforeEach(() => {
    jest.clearAllMocks();
    version = "v1";
    inbox = Array.from({ length: 120 }, (_, i) => `m${i}`);
    gmail.gmailFor.mockReturnValue({});
    gmail.listMessageIds.mockImplementation(async (_g, _u, count) => inbox.slice(0, count));
    gmail.getMessage.mockImplementation(async (_g, _u, id) => ({
        gmailId: id, subject: `Subject ${id}`, from: "a@b.c", snippet: "", gmailLabels: [],
        receivedAt: new Date()
    }));
    classifier.modelVersion.mockImplementation(async () => version);
    classifier.classify.mockImplementation(async (emails) =>
        emails.map((e) => ({ ...e, category: "updates", modelVersion: version })));
});

async function login(email = "scan@example.com") {
    const agent = request.agent(app);
    const { body } = await agent.post("/register").send({ name: "S", email, pass: "password123" });
    return { agent, id: body.user._id };
}
async function scan({ agent, id }, count) {
    await agent.post("/emails/scan").send({ count }).expect(202);
    await getScan(id).finished;
    return (await agent.get("/emails/scan")).body;
}

test("a repeat scan only fetches new emails", async () => {
    const user = await login();
    expect(await scan(user, 120)).toMatchObject({ status: "done", done: 120, fetched: 120 });
    inbox.unshift("new1", "new2");
    expect(await scan(user, 122)).toMatchObject({ status: "done", done: 122, fetched: 2 });
    expect(gmail.getMessage).toHaveBeenCalledTimes(122);
    expect((await user.agent.get("/stats")).body).toMatchObject({
        emailsAnalysed: 122, categories: { updates: 122 }
    });
});

test("the dashboard shows only the latest scan, and a failed scan changes nothing", async () => {
    const user = await login();
    const shown = async () => ({
        list: (await user.agent.get("/emails")).body, stats: (await user.agent.get("/stats")).body
    });
    await scan(user, 100);
    inbox.unshift("new1");
    expect(await scan(user, 10)).toMatchObject({ status: "done", total: 10, fetched: 1 });
    let now = await shown();
    expect(now.list).toMatchObject({ total: 10, pages: 1 });
    expect(now.list.emails.map((e) => e.subject).sort())
        .toEqual(inbox.slice(0, 10).map((id) => `Subject ${id}`).sort());
    expect(now.stats).toMatchObject({ emailsAnalysed: 10, categories: { updates: 10 } });
    expect(now.stats).not.toHaveProperty("gmailIds");
    expect(await Email.countDocuments()).toBe(101);

    // A correction keeps the count at ten.
    await user.agent.patch(`/emails/${now.list.emails[0]._id}/category`).send({ category: "job" }).expect(200);
    expect((await shown()).stats).toMatchObject({ emailsAnalysed: 10, categories: { updates: 9, job: 1 } });

    jest.spyOn(console, "error").mockImplementation(() => {});
    gmail.listMessageIds.mockRejectedValueOnce(new Error("offline"));
    expect(await scan(user, 50)).toMatchObject({ status: "failed" });
    expect((await shown()).list.total).toBe(10);

    // Going back to 100 downloads nothing again.
    expect(await scan(user, 100)).toMatchObject({ fetched: 0 });
    expect((await shown()).list.total).toBe(100);
});

test("a new model re-classifies saved emails without calling Gmail again", async () => {
    const user = await login();
    await scan(user, 60);
    version = "v2";
    expect(await scan(user, 60)).toMatchObject({ status: "done", fetched: 0 });
    expect(gmail.getMessage).toHaveBeenCalledTimes(60);
    expect(await Email.countDocuments({ modelVersion: "v2" })).toBe(60);
});

test("a new model never overrides the user's correction", async () => {
    const user = await login();
    await scan(user, 3);
    const email = await Email.findOne({ gmailId: "m0" });
    await user.agent.patch(`/emails/${email._id}/category`).send({ category: "personal" }).expect(200);
    version = "v2";
    expect(await scan(user, 3)).toMatchObject({ status: "done", done: 3 });
    expect((await user.agent.get("/stats")).body.categories).toEqual({ updates: 2, personal: 1 });
});

test("corrections need a real category and the email's owner", async () => {
    const one = await login("one@example.com");
    await scan(one, 1);
    const url = `/emails/${(await Email.findOne())._id}/category`;
    await one.agent.patch(url).send({ category: "nonsense" }).expect(400);
    const two = await login("two@example.com");
    await two.agent.patch(url).send({ category: "spam" }).expect(404);
    await request(app).patch(url).send({ category: "spam" }).expect(401);
    expect((await Email.findOne()).category).toBe("updates");
});

test("emails come ten to a page and can be filtered by several categories", async () => {
    const user = await login();
    await scan(user, 25);
    await Email.updateMany({ gmailId: { $in: ["m0", "m1"] } }, { category: "job" });
    await Email.updateOne({ gmailId: "m2" }, { category: "spam" });
    const get = async (query) => (await user.agent.get(`/emails${query}`).expect(200)).body;
    const last = await get("?page=3");
    expect(last).toMatchObject({ total: 25, pages: 3 });
    expect(last.emails).toHaveLength(5);
    expect((await get("?category=job")).total).toBe(2);
    expect((await get("?category=job,spam")).total).toBe(3);
    expect((await get("?category=")).total).toBe(0);
});

test("the full email is read from Gmail for its owner only, with clear errors", async () => {
    const one = await login("one@example.com");
    await scan(one, 1);
    const url = `/emails/${(await Email.findOne())._id}/body`;
    gmail.getBody.mockResolvedValue({ html: "<b>Hi</b>", text: "Hi" });
    expect((await one.agent.get(url).expect(200)).body.html).toBe("<b>Hi</b>");
    const two = await login("two@example.com");
    await two.agent.get(url).expect(404);
    await request(app).get(url).expect(401);
    expect(gmail.getBody).toHaveBeenCalledTimes(1);
    gmail.getBody.mockRejectedValue(Object.assign(new Error("Sign in again"), { code: "GOOGLE_RECONNECT" }));
    expect((await one.agent.get(url).expect(409)).body.message).toBe("Sign in again");
    gmail.getBody.mockRejectedValue(Object.assign(new Error("private detail"), { status: 400 }));
    expect((await one.agent.get(url).expect(502)).body.message).not.toContain("private");
});

test("saved emails are private to their owner", async () => {
    const one = await login("one@example.com");
    await scan(one, 10);
    const two = await login("two@example.com");
    expect((await one.agent.get("/emails")).body.total).toBe(10);
    expect((await two.agent.get("/emails")).body.total).toBe(0);
    await request(app).get("/emails").expect(401);
});

test("bad counts are refused and failures are reported", async () => {
    const user = await login();
    for (const count of [0, 1001, "ten"]) {
        await user.agent.post("/emails/scan").send({ count }).expect(400);
    }
    jest.spyOn(console, "error").mockImplementation(() => {});
    gmail.listMessageIds.mockRejectedValue(
        Object.assign(new Error("Sign in again"), { code: "GOOGLE_RECONNECT" }));
    expect(await scan(user, 10)).toMatchObject({ status: "failed", code: "GOOGLE_RECONNECT" });
});

test("rate limiter never exceeds its budget in any window", async () => {
    const limiter = new RateLimiter(100, 200);
    const times = [];
    await Promise.all(Array.from({ length: 15 }, () => limiter.take(20).then(() => times.push(Date.now()))));
    for (const t of times) {
        expect(times.filter((x) => x >= t && x < t + 195).length).toBeLessThanOrEqual(5);
    }
});
