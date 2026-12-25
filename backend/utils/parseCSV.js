const fs = require("fs");
const csv = require("csv-parser");

function parseCSV(filePath) {
    return new Promise((resolve, reject) => {

        const recipients = [];

        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", (row) => {

                const cleanedRow = {};

                Object.keys(row).forEach((key) => {
                    cleanedRow[key.trim()] = row[key];
                });

                recipients.push({
                    name: cleanedRow["Name"]?.trim(),
                    email: cleanedRow["Email"]?.trim().toLowerCase()
                });

            })
            .on("end", () => {
                resolve(recipients);
            })
            .on("error", (error) => {
                reject(error);
            });

    });
}

module.exports = parseCSV;