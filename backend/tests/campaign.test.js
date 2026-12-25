jest.mock("../services/brevoService", () => ({ sendEmail: jest.fn() }));
const request = require("supertest");
const XLSX = require("xlsx");
const { sendEmail } = require("../services/brevoService");
const app = require("../app");
const useDatabase = require("./db");
const Recipient = require("../models/Recipient");
const Campaign = require("../models/Campaign");

useDatabase();
beforeEach(() => {
    let n = 0;
    sendEmail.mockReset().mockImplementation(async () => ({ messageId: `<${++n}>` }));
});

async function login(email) {
    const agent = request.agent(app);
    await agent.post("/register").send({ name: "C", email, pass: "password123" });
    return agent;
}
const draft = {
    campaignName: "Test", subject: "Hi", htmlContent: "<p>{{name}} {{email}}</p>",
    recipients: [{ name: "<b>$& Ann</b>", email: "ann@example.com" }, { name: "Bo", email: "bo@example.com" }]
};
const create = async (agent) =>
    (await agent.post("/campaign/create").send(draft).expect(201)).body.campaignId;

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
    expect(sendEmail).not.toHaveBeenCalled();
});

test("sending personalises safely and cannot happen twice", async () => {
    const agent = await login("a@example.com");
    const id = await create(agent);
    await agent.post(`/campaign/send/${id}`).expect(200);
    await agent.post(`/campaign/send/${id}`).expect(409);
    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(sendEmail.mock.calls[0][0].html)
        .toBe("<p>&#60;b&#62;$&#38; Ann&#60;/b&#62; ann@example.com</p>");
});

test("after a failure, retrying only emails the people who were missed", async () => {
    const agent = await login("b@example.com");
    const id = await create(agent);
    sendEmail.mockRejectedValueOnce(new Error("Brevo down"));
    await agent.post(`/campaign/send/${id}`).expect(502);
    await agent.post(`/campaign/send/${id}`).expect(200);
    expect(sendEmail.mock.calls.map(([m]) => m.to))
        .toEqual(["ann@example.com", "bo@example.com", "ann@example.com"]);
});

test("the webhook needs its token and never moves a status backwards", async () => {
    const agent = await login("c@example.com");
    const id = await create(agent);
    await agent.post(`/campaign/send/${id}`);
    const hook = (event, token = "hook-secret") => request(app)
        .post(`/brevo-webhook?token=${token}`).send({ event, "message-id": "<1>" });
    await hook("delivered", "wrong").expect(401);
    await hook("click").expect(200);
    await hook("delivered").expect(200);
    expect((await Recipient.findOne({ messageId: "<1>" })).status).toBe("Clicked");
    expect(await Campaign.findById(id)).toMatchObject({ delivered: 1, opened: 1, clicked: 1 });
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
