const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

const storage = multer.diskStorage({
    destination: path.join(__dirname, "..", "uploads"),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, crypto.randomBytes(16).toString("hex") + ext);
    }
});

const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

module.exports = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (allowed.includes(file.mimetype)) return cb(null, true);
        cb(new Error("Only JPG, PNG, WEBP or PDF files are allowed"));
    }
});
