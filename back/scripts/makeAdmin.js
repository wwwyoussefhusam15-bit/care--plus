// Usage: npm run make-admin -- admin@a.com
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/user");

(async () => {
    const email = (process.argv[2] || "").trim().toLowerCase();
    if (!email) {
        console.log("Usage: npm run make-admin -- your@email.com");
        process.exit(1);
    }
    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOneAndUpdate({ email }, { role: "Admin" }, { new: true });
    console.log(user ? `Done: ${user.email} is now ${user.role}` : "User not found - register first");
    await mongoose.disconnect();
})();
