const router = require("express").Router();
const { adminDashboard, employeeDashboard } = require("../controllers/dashboardController");
const { protect, managerOnly } = require("../middleware/auth");

router.get("/admin", protect, managerOnly, adminDashboard);
router.get("/employee", protect, employeeDashboard);

module.exports = router;
