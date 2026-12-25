const { Readable } = require("stream");
const csv = require("csv-parser");
const toRecipient = require("./toRecipient");

module.exports = function parseCSV(buffer) {
    return new Promise((resolve, reject) => {
        const recipients = [];
        // Excel adds an invisible mark to the start of CSV files; drop it.
        Readable.from([buffer.toString("utf8").replace(/^\uFEFF/, "")])
            .pipe(csv())
            .on("data", (row) => recipients.push(toRecipient(row)))
            .on("end", () => resolve(recipients))
            .on("error", reject);
    });
};
