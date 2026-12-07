const router = require("express").Router();
const { adminDashboard, employeeDashboard } = require("../controllers/dashboardController");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/admin", protect, adminOnly, adminDashboard);
router.get("/employee", protect, employeeDashboard);

module.exports = router;
