jest.mock("../services/gmailClient");
const request = require("supertest");
const XLSX = require("xlsx");
const gmail = require("../services/gmailClient");
const app = require("../app");
const useDatabase = require("./db");
const Recipient = require("../models/Recipient");
const Campaign = require("../models/Campaign");
const User = require("../models/User");
const { whenFinished, recoverInterrupted } = require("../services/campaignSender");

useDatabase();
let sent;
beforeEach(() => {
    sent = [];
    jest.spyOn(console, "error").mockImplementation(() => {});
    gmail.gmailFor.mockReset().mockReturnValue({});
    gmail.sendMessage.mockReset().mockImplementation(async (_g, _u, raw) => {
        sent.push(readEmail(raw));
        return `id${sent.length}`;
    });
});

function readEmail(raw) {
    const text = Buffer.from(raw, "base64url").toString();
    const [head, ...rest] = text.split("\r\n\r\n");
    const body = rest.join("\r\n\r\n");
    const html = /base64/i.test(head) ? Buffer.from(body, "base64").toString()
        : /quoted-printable/i.test(head)
            ? body.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
            : body;
    return { head: head.replace(/\r\n\s/g, " "), to: /^To: .*?([^\s<>]+@[^\s<>]+)/m.exec(head)?.[1], html };
}
async function login(email, canSend = true) {
    const agent = request.agent(app);
    const { body } = await agent.post("/register").send({ name: "C", email, pass: "password123" });
    await User.updateOne({ _id: body.user._id }, { canSend });
    agent.id = body.user._id;
    return agent;
}
const draft = {
    campaignName: "Test", subject: "Hi", htmlContent: "<p>{{name}} {{email}}</p>",
    recipients: [{ name: "<b>$& Ann</b>", email: "ann@example.com" }, { name: "Bo", email: "bo@example.com" }]
};
const create = async (agent, extra) =>
    (await agent.post("/campaign/create").send({ ...draft, ...extra }).expect(201)).body.campaignId;
async function send(agent, id) {
    await agent.post(`/campaign/send/${id}`).expect(202);
    await whenFinished(agent.id);
    return (await agent.get(`/campaign/analytics/${id}`).expect(200)).body;
}
const fail = (code) => Object.assign(new Error("failed"), { code });

test("campaign routes need login, and other users' campaigns are invisible", async () => {
    await request(app).get("/campaign/list").expect(401);
    const owner = await login("owner@example.com");
    const other = await login("other@example.com");
    const id = await create(owner);
    await request(app).post(`/campaign/send/${id}`).expect(401);
    await other.post(`/campaign/send/${id}`).expect(404);
    await other.get(`/campaign/analytics/${id}`).expect(404);
    await other.delete(`/campaign/delete/${id}`).expect(404);
    expect((await other.get("/campaign/list")).body).toEqual([]);
    expect(sent).toEqual([]);
});

test("nothing is sent until the user allows it", async () => {
    const agent = await login("n@example.com", false);
    const id = await create(agent);
    expect((await agent.post(`/campaign/send/${id}`).expect(409)).body.code).toBe("GOOGLE_SEND_PERMISSION");
    expect((await Campaign.findById(id)).status).toBe("Draft");
});

test("sending personalises safely and cannot happen twice", async () => {
    const agent = await login("a@example.com");
    const id = await create(agent, { subject: "नमस्ते\r\nBcc: evil@example.com" });
    const [one, two] = await Promise.all([1, 2].map(() => agent.post(`/campaign/send/${id}`)));
    expect([one.status, two.status].sort()).toEqual([202, 409]);
    await whenFinished(agent.id);
    await agent.post(`/campaign/send/${id}`).expect(409);
    expect(sent.map((m) => m.to)).toEqual(["ann@example.com", "bo@example.com"]);
    expect(sent[0].html).toContain("<p>&#60;b&#62;$&#38; Ann&#60;/b&#62; ann@example.com</p>");
    expect(sent[0].head).not.toMatch(/^Bcc:/m);
});

test("opens and clicks are counted, and only our own links redirect", async () => {
    const agent = await login("t@example.com");
    const id = await create(agent, {
        htmlContent: '<body><a class="x" href="https://shop.example/?a=1&amp;b=2">Go</a><a href="mailto:x@y.z">Mail</a></body>'
    });
    expect(await send(agent, id)).toMatchObject({ status: "Sent", sent: 2, opened: 0, clicked: 0, failed: 0, tracked: true });
    const { html } = sent[0];
    expect(html).toContain('href="mailto:x@y.z"');
    const path = (url) => url.replace("https://track.example", "").replace(/&amp;/g, "&");
    const link = path(/href="(https:\/\/track[^"]+)"/.exec(html)[1]);
    const pixel = path(/src="(https:\/\/track[^"]+)"/.exec(html)[1]);
    const counts = async () => (await agent.get("/campaign/list")).body[0];

    // Straight after sending, the image was loaded by a mail system, not a person.
    await request(app).get(pixel).expect(200).expect("Content-Type", /gif/);
    expect(await counts()).toMatchObject({ sent: 2, opened: 0, clicked: 0 });
    await Recipient.updateMany({}, { sentAt: new Date(Date.now() - 21 * 1000) });
    await request(app).get(pixel).expect(200);
    expect(await counts()).toMatchObject({ sent: 2, opened: 1, clicked: 0 });
    const click = await request(app).get(link).expect(302);
    expect(click.headers.location).toBe("https://shop.example/?a=1&b=2");
    await request(app).get(pixel).expect(200);
    expect(await counts()).toMatchObject({ sent: 2, opened: 1, clicked: 1 });

    await request(app).get(link.replace("shop.example", "evil.example")).expect(400);
    await request(app).get("/t/c/abc?u=https://evil.example").expect(400);
    await agent.delete(`/campaign/delete/${id}`).expect(200);
    await request(app).get(link).expect(302);
});

test("addresses pasted as plain text are tracked too, and nothing else changes", async () => {
    const { addTracking } = require("../services/tracking");
    const links = (html) => [...addTracking(html, "tok").matchAll(/<a href="([^"]+)">(.*?)<\/a>/g)]
        .map(([, href, text]) => [new URL(href.replace(/&amp;/g, "&")).searchParams.get("u"), text]);
    expect(links("Watch https://youtu.be/a?v=1&amp;t=2. (or www.shop.example)")).toEqual([
        ["https://youtu.be/a?v=1&t=2", "https://youtu.be/a?v=1&amp;t=2"],
        ["https://www.shop.example", "www.shop.example"]
    ]);
    expect(links("https://en.example/A_(b)<br>https://x.example/?q=1&t=2&nbsp;hi")).toEqual([
        ["https://en.example/A_(b)", "https://en.example/A_(b)"], ["https://x.example/?q=1&t=2", "https://x.example/?q=1&t=2"]
    ]);
    // An existing link is tracked once, even when its words are an address.
    expect(links('<a href="https://a.example">https://a.example</a>')).toEqual([["https://a.example", "https://a.example"]]);
    for (const html of [
        '<img alt="a > https://a.example" src="https://a.example/x.png">',
        "<style>body{background:url(https://a.example/x.png)}</style>", "<title>https://a.example</title>",
        "<!-- https://a.example -->", "3 < 4, me@www.example and http:// alone"
    ]) expect(addTracking(html, "tok").startsWith(html)).toBe(true);

    // The whole way: paste an address, send, click, count.
    const agent = await login("w@example.com");
    const id = await create(agent, { htmlContent: "Hi {{name}} https://youtu.be/abc" });
    await send(agent, id);
    const link = /href="https:\/\/track\.example([^"]+)"/.exec(sent[0].html)[1].replace(/&amp;/g, "&");
    expect((await request(app).get(link).expect(302)).headers.location).toBe("https://youtu.be/abc");
    expect((await agent.get(`/campaign/analytics/${id}`)).body).toMatchObject({ sent: 2, clicked: 1 });
});

test("the public address only serves tracking, never login or emails", async () => {
    const visit = (path, host) => request(app).get(path).set("Host", host);
    await visit("/t/o/none.gif", "track.example").expect(200);
    await visit("/current-user", "track.example").expect(404);
    await visit("/T/../emails", "track.example").expect(404);
    await request(app).post("/login").set("Host", "track.example").send({}).expect(404);
    await visit("/current-user", "localhost:5000").expect(401);
});

test("a refused address is skipped, and the rest are sent", async () => {
    const agent = await login("b@example.com");
    const id = await create(agent);
    gmail.sendMessage.mockRejectedValueOnce(fail("GMAIL_REFUSED"));
    expect(await send(agent, id)).toMatchObject({ status: "Sent", sent: 1, failed: 1 });
});

test("a pause keeps the unsent person, and an unclear send is never repeated", async () => {
    const agent = await login("p@example.com");
    const id = await create(agent);
    gmail.sendMessage.mockRejectedValueOnce(fail("GMAIL_LIMIT"));
    expect(await send(agent, id)).toMatchObject({ status: "Paused", sent: 0, failed: 0, note: expect.stringMatching(/tomorrow/) });
    gmail.sendMessage.mockRejectedValueOnce(new Error("socket hang up"));
    expect(await send(agent, id)).toMatchObject({ status: "Paused", failed: 1 });
    expect(await send(agent, id)).toMatchObject({ status: "Sent", sent: 1, failed: 1 });
    expect(sent.map((m) => m.to)).toEqual(["bo@example.com"]);
});

test("the daily limit covers all of a user's campaigns", async () => {
    const agent = await login("l@example.com"); // the limit is 3 in tests
    await send(agent, await create(agent));
    const second = await create(agent);
    expect(await send(agent, second)).toMatchObject({ status: "Paused", sent: 1 });
    await Recipient.updateMany({}, { sentAt: new Date(Date.now() - 25 * 60 * 60 * 1000) });
    expect(await send(agent, second)).toMatchObject({ status: "Sent", sent: 2, note: "" });
});

test("after a restart, unfinished campaigns can continue without duplicates", async () => {
    const agent = await login("r@example.com");
    const id = await create(agent);
    await Campaign.updateOne({ _id: id }, { status: "Sending" });
    await Recipient.updateOne({ email: "ann@example.com" }, { status: "Sending" });
    await recoverInterrupted();
    expect(await send(agent, id)).toMatchObject({ status: "Sent", sent: 1, failed: 1 });
    expect(sent.map((m) => m.to)).toEqual(["bo@example.com"]);
});

test("analytics lists each recipient with their own status, without tracking codes", async () => {
    const agent = await login("e@example.com");
    const id = await create(agent);
    const list = async () => (await agent.get(`/campaign/analytics/${id}`).expect(200)).body.recipients;
    expect(await list()).toMatchObject([
        { name: "<b>$& Ann</b>", email: "ann@example.com", status: "Pending" },
        { name: "Bo", email: "bo@example.com", status: "Pending" }
    ]);
    await send(agent, id);
    await Recipient.updateOne({ email: "bo@example.com" }, { status: "Opened" });
    const after = await list();
    expect(after.map((r) => r.status)).toEqual(["Sent", "Opened"]);
    expect(Object.keys(after[0]).sort()).toEqual(["_id", "email", "name", "sentAt", "status"]);
});

test("campaigns sent before the move to Gmail keep their numbers", async () => {
    const agent = await login("c@example.com");
    const id = await create(agent);
    await Campaign.updateOne({ _id: id }, { status: "Sent" });
    await Recipient.updateOne({ email: "ann@example.com" }, { status: "Delivered" });
    await Recipient.updateOne({ email: "bo@example.com" }, { status: "Bounced" });
    expect((await agent.get(`/campaign/analytics/${id}`)).body)
        .toMatchObject({ status: "Sent", sent: 1, opened: 0, failed: 1 });
});

test("CSV and Excel files both work", async () => {
    const agent = await login("d@example.com");
    const rows = "\uFEFF Name ,Email\nAnn,ANN@example.com\nBad,nope\nAnn,ann@example.com\n";
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(
        [["Name", "Email"], ["Ann", "ANN@example.com"], ["Bad", "nope"], ["Ann", "ann@example.com"]]), "S");
    for (const [file, name] of [
        [Buffer.from(rows), "list.csv"],
        [XLSX.write(book, { type: "buffer", bookType: "xlsx" }), "list.xlsx"]
    ]) {
        const { body } = await agent.post("/campaign/upload").attach("file", file, name).expect(200);
        expect(body).toMatchObject({ validCount: 1, invalidCount: 1, duplicateCount: 1 });
        expect(body.validRecipients).toEqual([{ name: "Ann", email: "ann@example.com" }]);
    }
    await agent.post("/campaign/upload").attach("file", Buffer.from("x"), "a.exe").expect(400);
});
