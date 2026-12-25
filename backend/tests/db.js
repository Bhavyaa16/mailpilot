const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let server;
module.exports = function useDatabase() {
    beforeAll(async () => {
        server = await MongoMemoryServer.create();
        await mongoose.connect(server.getUri());
        await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    }, 600_000);
    beforeEach(() => Promise.all(
        Object.values(mongoose.models).map((m) => m.deleteMany({}))
    ));
    afterAll(async () => {
        await mongoose.disconnect();
        await server?.stop();
    });
};
