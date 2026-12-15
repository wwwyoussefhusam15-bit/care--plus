const jwt = require("jsonwebtoken");

// Requires "Authorization: Bearer <token>" where the token payload is { id, role }
function protect(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ message: "Not authenticated" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = { id: payload.id, role: payload.role };
        next();
    } catch (error) {
        res.status(401).json({ message: "Invalid or expired token" });
    }
}

function authorize(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "Not allowed" });
        }
        next();
    };
}

const staffOnly = authorize("Pharmacist", "Admin");

module.exports = { protect, authorize, staffOnly };
