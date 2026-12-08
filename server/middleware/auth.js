const jwt = require("jsonwebtoken");
const Employee = require("../models/Employee");
const { ROLES, MANAGER_ROLES } = require("../utils/roles");

// protect: requires a valid "Authorization: Bearer <token>" header.
// The user (and therefore the ROLE) is always re-read from MongoDB, so a role
// change, deactivation or deletion takes effect on the very next request.
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    const user = await Employee.findById(decoded.id);
    if (!user || user.isDeleted || !user.isActive) {
      return res.status(401).json({ message: "Account not found or inactive" });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized, invalid or expired token" });
  }
};

// authorize(...roles): use after protect. Allows only the listed roles.
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied: insufficient permissions" });
  }
  next();
};

const managerOnly = authorize(...MANAGER_ROLES); // system_admin + admin
const systemAdminOnly = authorize(ROLES.SYSTEM_ADMIN);

module.exports = { protect, authorize, managerOnly, systemAdminOnly };
