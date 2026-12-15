const express = require("express");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Prescription = require("../models/Prescription");
const { protect, staffOnly } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

const isStaff = (user) => user.role === "Pharmacist" || user.role === "Admin";

function makeInvoiceNumber() {
    const d = new Date();
    const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
    return `INV-${ymd}-${Math.floor(100000 + Math.random() * 900000)}`;
}

// Create order from the current cart
// body: { address, phone, paymentMethod?, prescriptionId? }
router.post("/", async (req, res) => {
    const reserved = []; // products whose stock we already reduced (for rollback)
    try {
        const { address, phone, paymentMethod, prescriptionId } = req.body;
        if (!address || !phone) return res.status(400).json({ message: "address and phone are required" });

        const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
        if (!cart || cart.items.length === 0) return res.status(400).json({ message: "Cart is empty" });

        const lines = cart.items.filter((i) => i.product && i.product.isActive);
        if (lines.length === 0) return res.status(400).json({ message: "No available products in cart" });

        // Prescription check
        const needsRx = lines.some((i) => i.product.requiresPrescription);
        let prescription;
        if (needsRx) {
            if (!prescriptionId) return res.status(400).json({ message: "A prescription is required for some items" });
            prescription = await Prescription.findOne({ _id: prescriptionId, user: req.user.id });
            if (!prescription || prescription.status !== "Approved") {
                return res.status(400).json({ message: "Prescription must be approved first" });
            }
        }

        // Reserve stock atomically per product
        for (const line of lines) {
            const ok = await Product.findOneAndUpdate(
                { _id: line.product._id, stock: { $gte: line.quantity } },
                { $inc: { stock: -line.quantity } }
            );
            if (!ok) {
                for (const r of reserved) await Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } });
                return res.status(400).json({ message: `Not enough stock for ${line.product.name}` });
            }
            reserved.push({ id: line.product._id, qty: line.quantity });
        }

        const items = lines.map((l) => ({
            product: l.product._id,
            name: l.product.name,
            price: l.product.price,
            quantity: l.quantity
        }));
        const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

        const order = await Order.create({
            user: req.user.id,
            invoiceNumber: makeInvoiceNumber(),
            items,
            total,
            address,
            phone,
            paymentMethod,
            prescription: prescription ? prescription._id : undefined
        });

        cart.items = [];
        await cart.save();

        res.status(201).json(order);
    } catch (e) {
        for (const r of reserved) await Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } });
        console.error(e);
        res.status(500).json({ message: "Something went wrong" });
    }
});

// My orders
router.get("/my", async (req, res) => {
    try {
        res.json(await Order.find({ user: req.user.id }).sort("-createdAt"));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

// Staff: all orders — GET /api/orders?status=Pending
router.get("/", staffOnly, async (req, res) => {
    try {
        const filter = req.query.status ? { status: req.query.status } : {};
        res.json(await Order.find(filter).populate("user", "name email").sort("-createdAt"));
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
});

async function loadOrderFor(req, res) {
    const order = await Order.findById(req.params.id).populate("user", "name email");
    if (!order) {
        res.status(404).json({ message: "Order not found" });
        return null;
    }
    const ownerId = order.user._id.toString();
    if (ownerId !== req.user.id && !isStaff(req.user)) {
        res.status(403).json({ message: "Not allowed" });
        return null;
    }
    return order;
}

router.get("/:id", async (req, res) => {
    try {
        const order = await loadOrderFor(req, res);
        if (order) res.json(order);
    } catch (e) {
        res.status(400).json({ message: "Invalid id" });
    }
});

// Invoice (JSON — the frontend can render/print it)
router.get("/:id/invoice", async (req, res) => {
    try {
        const order = await loadOrderFor(req, res);
        if (!order) return;

        res.json({
            invoiceNumber: order.invoiceNumber,
            date: order.createdAt,
            customer: { name: order.user.name, email: order.user.email, phone: order.phone, address: order.address },
            items: order.items.map((i) => ({
                name: i.name,
                price: i.price,
                quantity: i.quantity,
                subtotal: i.price * i.quantity
            })),
            total: order.total,
            paymentMethod: order.paymentMethod,
            status: order.status
        });
    } catch (e) {
        res.status(400).json({ message: "Invalid id" });
    }
});

// Staff: update status — body: { status }
router.patch("/:id/status", staffOnly, async (req, res) => {
    try {
        const { status } = req.body;
        if (!Order.STATUSES.includes(status)) {
            return res.status(400).json({ message: `status must be one of: ${Order.STATUSES.join(", ")}` });
        }

        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: "Order not found" });
        if (order.status === "Cancelled" || order.status === "Delivered") {
            return res.status(400).json({ message: `Order is already ${order.status}` });
        }

        if (status === "Cancelled") {
            for (const i of order.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } });
        }

        order.status = status;
        await order.save();
        res.json(order);
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

// Customer: cancel own order while it is still Pending
router.patch("/:id/cancel", async (req, res) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
        if (!order) return res.status(404).json({ message: "Order not found" });
        if (order.status !== "Pending") return res.status(400).json({ message: "Only pending orders can be cancelled" });

        for (const i of order.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } });
        order.status = "Cancelled";
        await order.save();
        res.json(order);
    } catch (e) {
        res.status(400).json({ message: "Invalid request" });
    }
});

module.exports = router;
