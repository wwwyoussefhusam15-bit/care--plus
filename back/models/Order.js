const mongoose = require("mongoose");

const ORDER_STATUSES = ["Pending", "Confirmed", "Preparing", "Shipped", "Delivered", "Cancelled"];

const orderSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        invoiceNumber: { type: String, unique: true },
        items: [
            {
                product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
                name: { type: String, required: true },
                price: { type: Number, required: true },
                quantity: { type: Number, required: true }
            }
        ],
        total: { type: Number, required: true },
        status: { type: String, enum: ORDER_STATUSES, default: "Pending" },
        address: { type: String, required: true },
        phone: { type: String, required: true },
        paymentMethod: { type: String, enum: ["Cash", "Card"], default: "Cash" },
        prescription: { type: mongoose.Schema.Types.ObjectId, ref: "Prescription" }
    },
    { timestamps: true }
);

orderSchema.statics.STATUSES = ORDER_STATUSES;

module.exports = mongoose.model("Order", orderSchema);
