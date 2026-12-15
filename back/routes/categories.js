const express = require("express");
const Category = require("../models/Category");
const Product = require("../models/Product");
const { protect, staffOnly } = require("../middleware/auth");

const router = express.Router();

// Public: list categories
router.get("/", async (req, res) => {
    try {
        res.json(await Category.find().sort("name"));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Staff: create
router.post("/", protect, staffOnly, async (req, res) => {
    try {
        const { name, description } = req.body;
        if (!name) return res.status(400).json({ message: "Name is required" });
        const category = await Category.create({ name, description });
        res.status(201).json(category);
    } catch (e) {
        if (e.code === 11000) return res.status(409).json({ message: "Category already exists" });
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Staff: update
router.put("/:id", protect, staffOnly, async (req, res) => {
    try {
        const { name, description } = req.body;
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            { name, description },
            { new: true, runValidators: true }
        );
        if (!category) return res.status(404).json({ message: "Category not found" });
        res.json(category);
    } catch (e) {
        if (e.code === 11000) return res.status(409).json({ message: "Category already exists" });
        res.status(400).json({ message: "Invalid request" });
    }
});

// Staff: delete (blocked if it still has products)
router.delete("/:id", protect, staffOnly, async (req, res) => {
    try {
        const used = await Product.exists({ category: req.params.id });
        if (used) return res.status(409).json({ message: "Category still has products" });
        const category = await Category.findByIdAndDelete(req.params.id);
        if (!category) return res.status(404).json({ message: "Category not found" });
        res.json({ message: "Category deleted" });
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

module.exports = router;
