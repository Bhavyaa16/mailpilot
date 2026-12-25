const { listMessageIds, getMessage, getBody, sendMessage, gmailFor } = require("../services/gmailClient");

const user = { _id: "u1" };
const fake = (messages) => ({ users: { messages } });

test("1000 emails are read across pages of 500", async () => {
    const list = jest.fn(async ({ maxResults, pageToken }) => ({ data: {
        messages: Array.from({ length: maxResults }, (_, i) => ({ id: `${pageToken ?? "p1"}-${i}` })),
        nextPageToken: pageToken ? "p3" : "p2"
    } }));
    const ids = await listMessageIds(fake({ list }), user, 1000);
    expect(new Set(ids).size).toBe(1000);
    expect(list).toHaveBeenCalledTimes(2);
});

test("an empty inbox is fine", async () => {
    expect(await listMessageIds(fake({ list: async () => ({ data: {} }) }), user, 10)).toEqual([]);
});

test("only headers are requested, and rate limits are retried", async () => {
    const get = jest.fn()
        .mockRejectedValueOnce({ status: 403, response: { data: { error: { errors: [{ reason: "userRateLimitExceeded" }] } } } })
        .mockResolvedValue({ data: {
            id: "1", internalDate: "1700000000000", snippet: "hi",
            payload: { headers: [{ name: "SUBJECT", value: "Hello" }] }
        } });
    const email = await getMessage(fake({ get }), user, "1");
    expect(email).toMatchObject({ subject: "Hello", snippet: "hi", from: "" });
    expect(get.mock.calls[0][0].format).toBe("metadata");
    expect(get).toHaveBeenCalledTimes(2);
});

test("a deleted email is skipped and an expired login asks to reconnect", async () => {
    const failing = (error) => fake({ get: async () => { throw error; } });
    expect(await getMessage(failing({ status: 404 }), user, "1")).toBeNull();
    await expect(getMessage(failing({ status: 400, response: { data: { error: "invalid_grant" } } }), user, "1"))
        .rejects.toMatchObject({ code: "GOOGLE_RECONNECT" });
    expect(() => gmailFor({ refreshToken: "old-plain-token" })).toThrow(/sign in with Google/i);
});

test("the full email is found inside nested parts, without attachments", async () => {
    const part = (mimeType, text, filename = "") =>
        ({ mimeType, filename, body: { data: Buffer.from(text).toString("base64url") } });
    const get = async () => ({ data: { payload: { mimeType: "multipart/mixed", parts: [
        part("text/plain", "attached file", "notes.txt"),
        { mimeType: "multipart/alternative", parts: [part("text/plain", "Price ₹500"), part("text/html", "<b>₹500</b>")] }
    ] } } });
    expect(await getBody(fake({ get }), user, "1")).toEqual({ text: "Price ₹500", html: "<b>₹500</b>" });
    expect(await getBody(fake({ get: async () => ({ data: {} }) }), user, "1")).toEqual({ text: "", html: "" });
});

test("sending never retries a server error, and explains why it failed", async () => {
    const failing = (status, reason) => jest.fn(async () => {
        throw { message: "x", status, response: { data: { error: { errors: [{ reason }] } } } };
    });
    for (const [status, reason, code] of [
        [503, "backendError", undefined],
        [403, "insufficientPermissions", "GOOGLE_SEND_PERMISSION"],
        [400, "invalidArgument", "GMAIL_REFUSED"],
        [401, "authError", "GOOGLE_RECONNECT"]
    ]) {
        const send = failing(status, reason);
        const error = await sendMessage(fake({ send }), user, "raw").catch((e) => e);
        expect(error.code).toBe(code);
        expect(send).toHaveBeenCalledTimes(1);
    }
    const send = jest.fn(async () => ({ data: { id: "m1" } }));
    expect(await sendMessage(fake({ send }), user, "raw")).toBe("m1");
    expect(send).toHaveBeenCalledWith({ userId: "me", requestBody: { raw: "raw" } });
});
