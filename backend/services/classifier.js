const axios = require("axios");
const env = require("../config/env");

const api = axios.create({ baseURL: env.mlUrl, timeout: 30_000 });

const forModel = ({ from, subject, snippet }) => ({ from, subject, snippet });

async function modelVersion() {
    return (await api.get("/health")).data.version;
}

async function classify(emails) {
    if (!emails.length) return [];
    const { data } = await api.post("/predict-batch", { emails: emails.map(forModel) });
    return emails.map((email, i) => ({
        ...email,
        category: data.categories[i],
        modelVersion: data.version
    }));
}

module.exports = { classify, modelVersion };
