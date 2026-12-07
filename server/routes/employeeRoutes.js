const router = require("express").Router();
const c = require("../controllers/employeeController");
const { protect, adminOnly } = require("../middleware/auth");

// Every employee-management route is admin only
router.use(protect, adminOnly);

router.route("/").get(c.getEmployees).post(c.createEmployee);
router.route("/:id").get(c.getEmployee).put(c.updateEmployee).delete(c.deleteEmployee);

module.exports = router;
