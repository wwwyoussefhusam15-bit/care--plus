// Run with:  npm test
// Starts the server (if it is not already running), tests the Products & Orders
// features end to end, then cleans up the test data.
require("dotenv").config();
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const User = require("../models/user");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Prescription = require("../models/Prescription");

const PORT = process.env.PORT || 5000;
const BASE = `http://localhost:${PORT}/api`;

let passed = 0;
let failed = 0;

function check(name, condition, extra) {
    if (condition) {
        passed++;
        console.log(`  ✓ ${name}`);
    } else {
        failed++;
        console.log(`  ✗ ${name}${extra ? "  -> " + extra : ""}`);
    }
}

async function call(method, url, body, token) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let payload;
    if (body instanceof FormData) {
        payload = body;
    } else if (body) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }
    const res = await fetch(BASE + url, { method, headers, body: payload });
    let data = null;
    try { data = await res.json(); } catch (e) { /* no json body */ }
    return { status: res.status, data };
}

async function serverIsUp() {
    try {
        const r = await fetch(BASE + "/products");
        return r.status === 200;
    } catch (e) {
        return false;
    }
}

function startServer() {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, ["server.js"], {
            cwd: path.join(__dirname, ".."),
            env: process.env
        });
        let output = "";
        const timer = setTimeout(() => {
            child.kill();
            reject(new Error("Server did not start in 20s.\n" + output));
        }, 30000);

        const onData = (d) => {
            output += d.toString();
            if (output.includes("Server is running")) {
                clearTimeout(timer);
                resolve(child);
            }
            if (output.includes("Database connection failed")) {
                clearTimeout(timer);
                child.kill();
                reject(new Error("MongoDB is not reachable. Check that MongoDB is running and MONGO_URI in .env is correct.\n" + output));
            }
        };
        child.stdout.on("data", onData);
        child.stderr.on("data", onData);
        child.on("exit", (code) => {
            if (!output.includes("Server is running")) {
                clearTimeout(timer);
                reject(new Error("Server exited early.\n" + output));
            }
        });
    });
}

(async () => {
    let child = null;
    const created = {};

    try {
        if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
            throw new Error("Missing .env file. Copy .env.example to .env and set MONGO_URI and JWT_SECRET.");
        }

        if (!(await serverIsUp())) {
            console.log("Starting server...");
            child = await startServer();
        }
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });

        const email = `test_${Date.now()}@careplus.test`;
        let r;

        console.log("\nAuth");
        r = await call("POST", "/auth/register", { name: "Test Admin", email, password: "123456" });
        check("register account", r.status === 201, r.status);
        const user = await User.findOneAndUpdate({ email }, { role: "Admin" }, { new: true });
        created.userId = user && user._id;
        check("set role to Admin", user && user.role === "Admin");
        r = await call("POST", "/auth/login", { email, password: "123456" });
        check("login returns token", r.status === 200 && !!(r.data && r.data.token), r.status);
        const token = r.data && r.data.token;

        console.log("\nCategories");
        r = await call("POST", "/categories", { name: "Test Cat " + Date.now() }, token);
        check("create category", r.status === 201, r.status);
        const catId = r.data && r.data._id;
        created.catId = catId;
        r = await call("POST", "/categories", { name: "x" });
        check("create category without token is rejected (401)", r.status === 401, r.status);

        console.log("\nProducts");
        r = await call("POST", "/products", { name: "Test Panadol", category: catId, price: 50, stock: 100 }, token);
        check("create product", r.status === 201, r.status);
        const prodId = r.data && r.data._id;
        created.prodId = prodId;
        r = await call("GET", "/products?search=Test Panadol");
        check("search finds the product", r.status === 200 && r.data.items.some((p) => p._id === prodId), r.status);
        r = await call("PATCH", `/products/${prodId}/price`, { price: 60 }, token);
        check("update price to 60", r.status === 200 && r.data.price === 60, r.status);
        r = await call("PATCH", `/products/${prodId}/stock`, { change: -5 }, token);
        check("reduce stock by 5 (95 left)", r.status === 200 && r.data.stock === 95, r.status);
        r = await call("PATCH", `/products/${prodId}/stock`, { change: -1000 }, token);
        check("cannot reduce stock below zero", r.status === 404, r.status);

        console.log("\nCart");
        r = await call("POST", "/cart/items", { productId: prodId, quantity: 2 }, token);
        check("add 2 items to cart", r.status === 200, r.status);
        r = await call("GET", "/cart", null, token);
        check("cart total is 120", r.status === 200 && r.data.total === 120, JSON.stringify(r.data && r.data.total));
        r = await call("POST", "/cart/items", { productId: prodId, quantity: 9999 }, token);
        check("cannot add more than stock", r.status === 400, r.status);

        console.log("\nOrders & invoice");
        r = await call("POST", "/orders", { address: "Giza, Egypt", phone: "01000000000" }, token);
        check("create order", r.status === 201 && !!(r.data && r.data.invoiceNumber), r.status);
        const orderId = r.data && r.data._id;
        created.orderId = orderId;
        r = await call("GET", "/products/" + prodId);
        check("stock reduced after order (93 left)", r.data && r.data.stock === 93, r.data && r.data.stock);
        r = await call("GET", "/cart", null, token);
        check("cart is empty after order", r.data && r.data.items.length === 0);
        r = await call("GET", `/orders/${orderId}/invoice`, null, token);
        check("invoice has total 120", r.status === 200 && r.data.total === 120, r.status);
        r = await call("PATCH", `/orders/${orderId}/status`, { status: "Confirmed" }, token);
        check("update status to Confirmed", r.status === 200 && r.data.status === "Confirmed", r.status);
        r = await call("GET", "/orders/my", null, token);
        check("order appears in my orders", r.status === 200 && r.data.length === 1, r.status);
        r = await call("PATCH", `/orders/${orderId}/status`, { status: "Cancelled" }, token);
        check("cancel order", r.status === 200 && r.data.status === "Cancelled", r.status);
        r = await call("GET", "/products/" + prodId);
        check("stock restored after cancel (95 left)", r.data && r.data.stock === 95, r.data && r.data.stock);

        console.log("\nPrescriptions");
        const form = new FormData();
        const file = fs.readFileSync(path.join(__dirname, "..", "test-files", "rx.png"));
        form.append("file", new Blob([file], { type: "image/png" }), "rx.png");
        r = await call("POST", "/prescriptions", form, token);
        check("upload prescription", r.status === 201 && r.data.status === "Pending", r.status);
        const rxId = r.data && r.data._id;
        r = await call("PATCH", `/prescriptions/${rxId}/review`, { status: "Approved", note: "OK" }, token);
        check("approve prescription", r.status === 200 && r.data.status === "Approved", r.status);

        const rxDoc = await Prescription.findById(rxId);
        if (rxDoc) {
            fs.rmSync(path.join(__dirname, "..", "uploads", rxDoc.file), { force: true });
        }
    } catch (e) {
        failed++;
        console.log("\n✗ Test run stopped:", e.message);
    } finally {
        // cleanup test data
        try {
            if (mongoose.connection.readyState === 1) {
                if (created.userId) {
                    await Order.deleteMany({ user: created.userId });
                    await Cart.deleteMany({ user: created.userId });
                    await Prescription.deleteMany({ user: created.userId });
                    await User.deleteOne({ _id: created.userId });
                }
                if (created.prodId) await mongoose.connection.collection("products").deleteOne({ _id: new mongoose.Types.ObjectId(created.prodId) });
                if (created.catId) await mongoose.connection.collection("categories").deleteOne({ _id: new mongoose.Types.ObjectId(created.catId) });
            }
        } catch (e) { /* ignore cleanup errors */ }

        await mongoose.disconnect().catch(() => {});
        if (child) child.kill();

        console.log(`\n${failed === 0 ? "ALL TESTS PASSED" : "SOME TESTS FAILED"}  (${passed} passed, ${failed} failed)`);
        process.exit(failed === 0 ? 0 : 1);
    }
})();
