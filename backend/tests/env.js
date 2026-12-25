// Fake settings: tests never touch the real database, Google or .env.
Object.assign(process.env, {
    MONGO_URI: "mongodb://127.0.0.1:1/never-used",
    GOOGLE_CLIENT_ID: "test-client",
    GOOGLE_CLIENT_SECRET: "test-secret",
    JWT_SECRET: "test-jwt-secret",
    TOKEN_ENCRYPTION_KEY: "ab".repeat(32),
    FRONTEND_URL: "http://localhost:5173",
    BACKEND_URL: "http://localhost:5000",
    PUBLIC_URL: "https://track.example",
    DAILY_SEND_LIMIT: "3",
    SEND_DELAY_MS: "0",
    ML_URL: "http://127.0.0.1:1",
    NODE_ENV: "test"
});
