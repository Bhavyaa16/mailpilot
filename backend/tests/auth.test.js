const request = require("supertest");
const app = require("../app");
const useDatabase = require("./db");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const Email = require("../models/Email");
const { encrypt, decrypt } = require("../lib/crypto");
const { upsertGoogleUser } = require("../config/passport");

useDatabase();

const account = { name: "Asha", email: "asha@example.com", pass: "password123" };
const cookiesOf = (res) => Object.fromEntries((res.headers["set-cookie"] ?? []).map((c) => {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    return [pair.slice(0, i), { value: pair.slice(i + 1), raw: c }];
}));
const refreshWith = (value) =>
    request(app).post("/auth/refresh").set("Cookie", `refresh_token=${value}`);

test("sign-up sets httpOnly cookies and never returns tokens in the body", async () => {
    const res = await request(app).post("/register").send(account).expect(201);
    const cookies = cookiesOf(res);
    for (const name of ["access_token", "refresh_token"]) {
        expect(cookies[name].raw).toMatch(/HttpOnly/i);
        expect(cookies[name].raw).toMatch(/SameSite=Lax/i);
        expect(JSON.stringify(res.body)).not.toContain(cookies[name].value);
    }
    expect(res.body.user.password).toBeUndefined();
});

test("password login gives a working session", async () => {
    await request(app).post("/register").send(account);
    const agent = request.agent(app);
    await agent.get("/current-user").expect(401);
    await agent.post("/login").send({ ...account, pass: "wrong-password" }).expect(401);
    await agent.post("/login").send(account).expect(200);
    const me = await agent.get("/current-user").expect(200);
    expect(me.body.email).toBe(account.email);
});

test("login rejects a query object in place of an email", async () => {
    await request(app).post("/register").send(account);
    await request(app).post("/login")
        .send({ email: { $ne: null }, pass: account.pass }).expect(401);
});

test("refresh gives a new token, and replaying an old one ends the login", async () => {
    const first = cookiesOf(await request(app).post("/register").send(account)).refresh_token.value;
    const second = cookiesOf(await refreshWith(first).expect(200)).refresh_token.value;
    expect(second).not.toBe(first);

    await RefreshToken.updateMany({ usedAt: { $ne: null } }, { usedAt: new Date(Date.now() - 60_000) });
    await refreshWith(first).expect(401);
    await refreshWith(second).expect(401);
});

test("refresh tokens are stored only as hashes", async () => {
    const token = cookiesOf(await request(app).post("/register").send(account)).refresh_token.value;
    expect(JSON.stringify(await RefreshToken.find().lean())).not.toContain(token);
});

test("logout ends the login on the server", async () => {
    const agent = request.agent(app);
    const token = cookiesOf(await agent.post("/register").send(account)).refresh_token.value;
    await agent.post("/auth/logout").expect(200);
    await agent.get("/current-user").expect(401);
    await refreshWith(token).expect(401);
});

test("deleting an account needs login and removes only that person's data", async () => {
    await request(app).delete("/delete-user").send({ email: account.email }).expect(401);
    const agent = request.agent(app);
    const { body } = await agent.post("/register").send(account);
    const other = await User.create({ name: "Other", email: "other@example.com" });
    const base = { gmailId: "1", category: "spam", modelVersion: "x" };
    await Email.create([{ ...base, userId: body.user._id }, { ...base, userId: other._id }]);

    await agent.delete("/delete-user").send({ email: other.email }).expect(200);
    expect(await User.find().distinct("email")).toEqual(["other@example.com"]);
    expect(await Email.countDocuments()).toBe(1);
});

test("changes requested by another website are refused", async () => {
    await request(app).post("/login").set("Origin", "https://evil.example").send(account).expect(403);
});

test("Google tokens are encrypted, and tampering is detected", async () => {
    const user = await upsertGoogleUser({
        accessToken: "ga", refreshToken: "google-refresh-token",
        profile: { id: "g1", displayName: "Asha", emails: [{ value: account.email }] }
    });
    const saved = await User.findById(user._id).lean();
    expect(saved.refreshToken).not.toContain("google-refresh-token");
    expect(decrypt(saved.refreshToken)).toBe("google-refresh-token");
    expect(decrypt("plain-old-token")).toBeNull();
    const bad = encrypt("secret").replace(/.{6}$/, "AAAAAA");
    expect(decrypt(bad)).toBeNull();
});

test("connecting Google removes a password set by whoever signed up first", async () => {
    await request(app).post("/register").send(account);
    await upsertGoogleUser({
        accessToken: "a", refreshToken: "r",
        profile: { id: "g1", displayName: "Asha", emails: [{ value: account.email }] }
    });
    await request(app).post("/login").send(account).expect(401);
    expect(await RefreshToken.countDocuments()).toBe(0);
});

test("Google sign-in asks for offline access and rejects a forged callback", async () => {
    const start = await request(app).get("/auth/google").expect(302);
    const url = new URL(start.headers.location);
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("state")).toBe(cookiesOf(start).oauth_state.value);

    const forged = await request(app).get("/auth/google/callback?code=x&state=wrong")
        .set("Cookie", "oauth_state=right").expect(302);
    expect(forged.headers.location).toContain("/signin?error=google");
});

test("permission to send is only asked for when needed, and remembered", async () => {
    const scopes = async (path) =>
        new URL((await request(app).get(path).expect(302)).headers.location).searchParams;
    expect((await scopes("/auth/google")).get("scope")).not.toContain("gmail.send");
    const agent = request.agent(app);
    await agent.post("/register").send(account);
    const asked = new URL((await agent.get("/auth/google?send=1").expect(302)).headers.location).searchParams;
    expect(asked.get("scope")).toContain("gmail.send");
    expect(asked.get("login_hint")).toBe(account.email);
    expect(asked.get("include_granted_scopes")).toBe("true");

    const profile = { id: "g1", displayName: "Asha", emails: [{ value: account.email }] };
    const signIn = (scope) => upsertGoogleUser({ accessToken: "a", refreshToken: "r", profile, scope });
    expect((await signIn("email https://www.googleapis.com/auth/gmail.send")).canSend).toBe(true);
    expect((await signIn("email")).canSend).toBe(false);
});

test("old debug routes are gone", async () => {
    for (const path of ["/debug-user", "/gmail-test", "/merge-test", "/test-ml"]) {
        await request(app).get(path).expect(404);
    }
});
