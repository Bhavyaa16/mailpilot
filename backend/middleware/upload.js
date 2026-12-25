const path = require("path");
const multer = require("multer");

// Kept in memory: recipient lists are personal data, so none are left on disk.
module.exports = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        const ok = [".csv", ".xlsx", ".xls"].includes(path.extname(file.originalname).toLowerCase());
        if (ok) return cb(null, true);
        cb(Object.assign(new Error("Only CSV and Excel files are allowed."), { status: 400 }));
    }
});
