const request = require("supertest");
const app = require("../app");
const useDatabase = require("./db");
const Application = require("../models/Application");
const Email = require("../models/Email");
const { parseJobEmail } = require("../services/jobParser");
const { syncApplications } = require("../services/applicationService");

const LINKEDIN = "LinkedIn <jobs@linkedin.com>";

test.each([
    [LINKEDIN, "Sam, your application was sent to Acme AI", "", "Acme AI", "", "applied"],
    [LINKEDIN, "Your application was viewed by Acme AI", "", "Acme AI", "", "applied"],
    [LINKEDIN, "Your application to Backend Developer at Acme Labs", "", "Acme Labs", "Backend Developer", "applied"],
    ["TestGorilla <a@testgorilla.com>", "Important: your assessment is waiting", "You have an assessment to complete for Globex. Start assessment", "Globex", "", "test"],
    ["x@initech.com", "Initech - Campus Recruitment", "You have been shortlisted for the test process under our program.", "Initech", "", "test"],
    ["XYZ Talent <talent@mail.xyz.com>", "Application follow-up", "Thank you for showing interest in the Associate Engineer position at our office", "XYZ", "Associate Engineer", "applied"],
    ["HR <hr@initech.co.in>", "Interview invitation", "We would like to invite you to an interview.", "Initech", "", "interview"],
    ["HR <hr@initech.com>", "Your application", "Thank you for applying. Unfortunately, we chose other candidates.", "Initech", "", "rejected"],
    ["HR <hr@initech.com>", "Offer letter", "We are pleased to offer you the Junior Developer role at Initech.", "Initech", "Junior Developer", "offer"]
])("reads %s | %s", (from, subject, snippet, company, role, status) => {
    expect(parseJobEmail({ from, subject, snippet })).toMatchObject({ company, role, status });
});

test.each([
    [LINKEDIN, "Acme is hiring for a Remote role", "Acme Software Developer role and more"],
    ["Naukri <a@naukri.com>", "Jobs with no degree requirement. Apply now!", "Fresh roles are filling fast"],
    ["Naukri <a@minis.naukri.com>", "1 lakh of a 10 LPA offer is only a maybe", "It is really two. A promise and a maybe."],
    ["Internshala <a@internshala.com>", "Hiring now: new opportunities at Acme and others", "Apply for free"],
    ["HackerRank <a@hackerrankforwork.com>", "Thanks for taking the Sample Test", "Thanks for completing Sample Test."],
    ["Helper <a@example.com>", "Tailor your application to the job", "Refine your resume and interview talking points."],
    [LINKEDIN, "Your application was sent", ""]
])("ignores %s | %s", (from, subject, snippet) => {
    expect(parseJobEmail({ from, subject, snippet })).toBeNull();
});

describe("tracker", () => {
    useDatabase();

    async function login(email = "jobs@example.com") {
        const agent = request.agent(app);
        const { body } = await agent.post("/register").send({ name: "S", email, pass: "password123" });
        return { agent, id: body.user._id };
    }
    let next = 0;
    const receive = (userId, subject, receivedAt, extra = {}) => Email.create({
        userId, gmailId: `g${next++}`, from: LINKEDIN, subject, receivedAt,
        category: "job", modelVersion: "v1", ...extra
    });
    const board = async (agent) => (await agent.get("/applications").expect(200)).body;
    const SENT = "Your application was sent to Acme";
    const later = () => new Date(Date.now() + 60_000);

    test("emails create one card and move it forward", async () => {
        const { agent, id } = await login();
        await receive(id, SENT, new Date("2026-01-01"));
        await receive(id, "Your interview with Acme", new Date("2026-01-05"));
        await receive(id, "Your application was viewed by Acme", new Date("2026-01-06"));
        await Promise.all([syncApplications(id), syncApplications(id)]);
        const cards = await board(agent);
        expect(cards).toHaveLength(1);
        expect(cards[0]).toMatchObject({ company: "Acme", status: "interview" });
    });

    test("old emails never undo the user's changes, newer ones update them", async () => {
        const { agent, id } = await login();
        await receive(id, SENT, new Date("2026-01-01"));
        await syncApplications(id);
        const [card] = await board(agent);
        await agent.patch(`/applications/${card._id}`).send({ status: "offer", company: "Acme Labs" }).expect(200);
        await receive(id, "Your interview with Acme", new Date("2026-01-05"));
        await syncApplications(id);
        expect(await board(agent)).toMatchObject([{ company: "Acme Labs", status: "offer" }]);
        await receive(id, "Your interview with Acme", later());
        await syncApplications(id);
        expect(await board(agent)).toMatchObject([{ company: "Acme Labs", status: "interview" }]);
    });

    test("a removed card stays away until a new email arrives", async () => {
        const { agent, id } = await login();
        await receive(id, SENT, new Date("2026-01-01"));
        await syncApplications(id);
        await agent.delete(`/applications/${(await board(agent))[0]._id}`).expect(200);
        await syncApplications(id);
        expect(await board(agent)).toEqual([]);
        await receive(id, SENT, later());
        await syncApplications(id);
        expect(await board(agent)).toHaveLength(1);
    });

    test("cards can be added by hand, including two roles at one company", async () => {
        const { agent } = await login();
        for (const role of ["Developer", "Tester"]) {
            await agent.post("/applications").send({ company: "Acme", role, status: "applied" }).expect(201);
        }
        expect(await board(agent)).toHaveLength(2);
        for (const body of [{}, { company: " ", status: "applied" }, { company: "A", status: "x" },
            { company: { $ne: 1 }, status: "applied" }, { company: "a".repeat(81), status: "applied" }]) {
            await agent.post("/applications").send(body).expect(400);
        }
    });

    test("cards and corrections are private to their owner", async () => {
        const one = await login("one@example.com");
        const two = await login("two@example.com");
        const email = await receive(one.id, SENT, new Date());
        await syncApplications(one.id);
        const [card] = await board(one.agent);
        expect(await board(two.agent)).toEqual([]);
        await two.agent.patch(`/applications/${card._id}`).send({ status: "offer" }).expect(404);
        await two.agent.delete(`/applications/${card._id}`).expect(404);
        await two.agent.patch(`/emails/${email._id}/category`).send({ category: "spam" }).expect(404);
        await request(app).get("/applications").expect(401);
    });

    test("correcting a category updates the chart and the tracker", async () => {
        const { agent, id } = await login();
        const email = await receive(id, SENT, new Date(), { category: "updates" });
        const url = `/emails/${email._id}/category`;
        await agent.patch(url).send({ category: "nonsense" }).expect(400);
        await agent.patch(url).send({ category: "job" }).expect(200);
        expect(await board(agent)).toHaveLength(1);
        expect((await agent.get("/stats")).body.categories).toEqual({ job: 1 });
        await agent.patch(url).send({ category: "promotions" }).expect(200);
        expect(await board(agent)).toEqual([]);
    });

    test("deleting the account deletes its cards", async () => {
        const { agent } = await login();
        await agent.post("/applications").send({ company: "Acme", status: "applied" }).expect(201);
        await agent.delete("/delete-user").expect(200);
        expect(await Application.countDocuments()).toBe(0);
    });
});
