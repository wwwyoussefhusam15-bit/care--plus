const express = require("express");
const Product = require("../models/Product");
const { protect, staffOnly } = require("../middleware/auth");

const router = express.Router();

// Public: list with search / category filter / pagination
// GET /api/products?search=panadol&category=<id>&page=1&limit=12
router.get("/", async (req, res) => {
    try {
        const { search, category } = req.query;
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(parseInt(req.query.limit) || 12, 100);

        const filter = { isActive: true };
        if (category) filter.category = category;
        if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

        const [items, total] = await Promise.all([
            Product.find(filter)
                .populate("category", "name")
                .sort("-createdAt")
                .skip((page - 1) * limit)
                .limit(limit),
            Product.countDocuments(filter)
        ]);

        res.json({ items, total, page, pages: Math.ceil(total / limit) });
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id).populate("category", "name");
        if (!product) return res.status(404).json({ message: "Product not found" });
        res.json(product);
    } catch (e) {
        res.status(400).json({ message: "Invalid id" });
    }
});

// Staff: create
router.post("/", protect, staffOnly, async (req, res) => {
    try {
        const { name, description, category, price, stock, image, requiresPrescription } = req.body;
        if (!name || !category || price === undefined) {
            return res.status(400).json({ message: "name, category and price are required" });
        }
        const product = await Product.create({
            name, description, category, price, stock, image, requiresPrescription
        });
        res.status(201).json(product);
    } catch (e) {
        res.status(400).json({ message: e.message });
    }
});

// Staff: update product data
router.put("/:id", protect, staffOnly, async (req, res) => {
    try {
        const allowed = ["name", "description", "category", "price", "stock", "image", "requiresPrescription", "isActive"];
        const update = {};
        allowed.forEach((k) => { if (req.body[k] !== undefined) update[k] = req.body[k]; });

        const product = await Product.findByIdAndUpdate(req.params.id, update, {
            new: true,
            runValidators: true
        });
        if (!product) return res.status(404).json({ message: "Product not found" });
        res.json(product);
    } catch (e) {
        res.status(400).json({ message: e.message });
    }
});

// Staff: inventory — set an exact stock, or add/remove with `change`
// body: { "stock": 50 }  or  { "change": -5 }
router.patch("/:id/stock", protect, staffOnly, async (req, res) => {
    try {
        const { stock, change } = req.body;
        let product;

        if (stock !== undefined) {
            if (stock < 0) return res.status(400).json({ message: "Stock cannot be negative" });
            product = await Product.findByIdAndUpdate(req.params.id, { stock }, { new: true });
        } else if (change !== undefined) {
            const filter = { _id: req.params.id };
            if (change < 0) filter.stock = { $gte: -change };
            product = await Product.findOneAndUpdate(filter, { $inc: { stock: change } }, { new: true });
        } else {
            return res.status(400).json({ message: "Send stock or change" });
        }

        if (!product) return res.status(404).json({ message: "Product not found or not enough stock" });
        res.json(product);
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

// Staff: price
router.patch("/:id/price", protect, staffOnly, async (req, res) => {
    try {
        const { price } = req.body;
        if (price === undefined || price < 0) return res.status(400).json({ message: "Valid price is required" });
        const product = await Product.findByIdAndUpdate(req.params.id, { price }, { new: true });
        if (!product) return res.status(404).json({ message: "Product not found" });
        res.json(product);
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

// Staff: low stock report — GET /api/products/reports/low-stock?threshold=10
router.get("/reports/low-stock", protect, staffOnly, async (req, res) => {
    try {
        const threshold = parseInt(req.query.threshold) || 10;
        res.json(await Product.find({ stock: { $lte: threshold } }).sort("stock"));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Staff: delete
router.delete("/:id", protect, staffOnly, async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).json({ message: "Product not found" });
        res.json({ message: "Product deleted" });
    } catch (e) {
        res.status(400).json({ message: "Invalid id" });
    }
});

module.exports = router;
