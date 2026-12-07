const jwt = require("jsonwebtoken");
const Employee = require("../models/Employee");

const publicUser = (u) => ({
  _id: u._id,
  employeeId: u.employeeId,
  name: u.name,
  email: u.email,
  department: u.department,
  designation: u.designation,
  role: u.role,
});

// POST /api/auth/login
// 1) find user by email (+ password, which is hidden by default)
// 2) compare password with bcrypt  3) return a signed JWT
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    const user = await Employee.findOne({ email: email.toLowerCase().trim() }).select("+password");
    // Same message for wrong email / wrong password so attackers learn nothing
    if (!user || user.isDeleted || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: "Your account is deactivated. Contact admin." });
    }
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const me = (req, res) => res.json({ user: publicUser(req.user) });

module.exports = { login, me };
