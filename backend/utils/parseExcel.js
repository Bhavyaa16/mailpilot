const XLSX = require("xlsx");
const toRecipient = require("./toRecipient");

module.exports = function parseExcel(buffer) {
    const book = XLSX.read(buffer, { type: "buffer" });
    const sheet = book.Sheets[book.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false }).map(toRecipient);
};
