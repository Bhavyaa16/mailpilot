// Finds the Name and Email columns whatever their spacing or capitals.
module.exports = function toRecipient(row) {
    const clean = {};
    for (const [key, value] of Object.entries(row)) {
        clean[key.trim().toLowerCase()] = String(value ?? "").trim();
    }
    return { name: clean.name ?? "", email: (clean.email ?? "").toLowerCase() };
};
