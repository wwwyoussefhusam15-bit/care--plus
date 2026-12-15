const express = require("express");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

async function getCartView(userId) {
    const cart = await Cart.findOne({ user: userId }).populate("items.product", "name price stock image requiresPrescription");
    if (!cart) return { items: [], total: 0 };

    const items = cart.items
        .filter((i) => i.product)
        .map((i) => ({
            product: i.product,
            quantity: i.quantity,
            subtotal: i.product.price * i.quantity
        }));

    return { items, total: items.reduce((s, i) => s + i.subtotal, 0) };
}

router.get("/", async (req, res) => {
    try {
        res.json(await getCartView(req.user.id));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Add item: { productId, quantity }
router.post("/items", async (req, res) => {
    try {
        const { productId } = req.body;
        const quantity = parseInt(req.body.quantity) || 1;
        if (!productId || quantity < 1) return res.status(400).json({ message: "Invalid product or quantity" });

        const product = await Product.findOne({ _id: productId, isActive: true });
        if (!product) return res.status(404).json({ message: "Product not found" });

        const cart = (await Cart.findOne({ user: req.user.id })) || new Cart({ user: req.user.id, items: [] });
        const existing = cart.items.find((i) => i.product.toString() === productId);
        const newQty = (existing ? existing.quantity : 0) + quantity;

        if (newQty > product.stock) return res.status(400).json({ message: "Not enough stock" });

        if (existing) existing.quantity = newQty;
        else cart.items.push({ product: productId, quantity });

        await cart.save();
        res.json(await getCartView(req.user.id));
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

// Change quantity: { quantity }
router.patch("/items/:productId", async (req, res) => {
    try {
        const quantity = parseInt(req.body.quantity);
        if (!quantity || quantity < 1) return res.status(400).json({ message: "Invalid quantity" });

        const product = await Product.findById(req.params.productId);
        if (!product) return res.status(404).json({ message: "Product not found" });
        if (quantity > product.stock) return res.status(400).json({ message: "Not enough stock" });

        const cart = await Cart.findOne({ user: req.user.id });
        const item = cart && cart.items.find((i) => i.product.toString() === req.params.productId);
        if (!item) return res.status(404).json({ message: "Item not in cart" });

        item.quantity = quantity;
        await cart.save();
        res.json(await getCartView(req.user.id));
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

router.delete("/items/:productId", async (req, res) => {
    try {
        await Cart.updateOne({ user: req.user.id }, { $pull: { items: { product: req.params.productId } } });
        res.json(await getCartView(req.user.id));
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

router.delete("/", async (req, res) => {
    try {
        await Cart.updateOne({ user: req.user.id }, { $set: { items: [] } });
        res.json({ items: [], total: 0 });
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

module.exports = router;
