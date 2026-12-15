const express = require("express");
const path = require("path");
const Prescription = require("../models/Prescription");
const upload = require("../middleware/upload");
const { protect, staffOnly } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

// Customer: upload — multipart/form-data with field name "file"
router.post("/", (req, res) => {
    upload.single("file")(req, res, async (err) => {
        if (err) return res.status(400).json({ message: err.message });
        if (!req.file) return res.status(400).json({ message: "File is required" });

        try {
            const prescription = await Prescription.create({
                user: req.user.id,
                file: req.file.filename
            });
            res.status(201).json(prescription);
        } catch (e) {
            res.status(500).json({ message: "Something went wrong" });
        }
    });
});

// Customer: my prescriptions
router.get("/my", async (req, res) => {
    try {
        res.json(await Prescription.find({ user: req.user.id }).sort("-createdAt"));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Staff: list for review — GET /api/prescriptions?status=Pending
router.get("/", staffOnly, async (req, res) => {
    try {
        const filter = req.query.status ? { status: req.query.status } : {};
        res.json(await Prescription.find(filter).populate("user", "name email").sort("-createdAt"));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Owner or staff: download the file (protected, not public)
router.get("/:id/file", async (req, res) => {
    try {
        const p = await Prescription.findById(req.params.id);
        if (!p) return res.status(404).json({ message: "Prescription not found" });

        const isStaff = req.user.role === "Pharmacist" || req.user.role === "Admin";
        if (p.user.toString() !== req.user.id && !isStaff) return res.status(403).json({ message: "Not allowed" });

        res.sendFile(path.join(__dirname, "..", "uploads", p.file));
    } catch (e) {
        res.status(400).json({ message: "Invalid id" });
    }
});

// Staff: review — body: { status: "Approved" | "Rejected", note? }
router.patch("/:id/review", staffOnly, async (req, res) => {
    try {
        const { status, note } = req.body;
        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({ message: "status must be Approved or Rejected" });
        }
        const p = await Prescription.findByIdAndUpdate(
            req.params.id,
            { status, note: note || "", reviewedBy: req.user.id, reviewedAt: new Date() },
            { new: true }
        );
        if (!p) return res.status(404).json({ message: "Prescription not found" });
        res.json(p);
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

module.exports = router;
