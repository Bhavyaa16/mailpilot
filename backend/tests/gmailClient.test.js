const { listMessageIds, getMessage, gmailFor } = require("../services/gmailClient");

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
