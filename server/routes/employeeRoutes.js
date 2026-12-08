const router = require("express").Router();
const c = require("../controllers/employeeController");
const { protect, managerOnly } = require("../middleware/auth");

// Every account-management route is for admin + system admin only.
// (The System Admin account itself is protected inside the controller.)
router.use(protect, managerOnly);

router.route("/").get(c.getEmployees).post(c.createEmployee);
router.route("/:id").get(c.getEmployee).put(c.updateEmployee).delete(c.deleteEmployee);

module.exports = router;
