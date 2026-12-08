const router = require("express").Router();
const c = require("../controllers/attendanceController");
const { protect, managerOnly } = require("../middleware/auth");

router.use(protect);

router.post("/check-in", c.checkIn);
router.post("/check-out", c.checkOut);
router.get("/my-records", c.getMyRecords); // must stay above "/:id"
router.get("/", managerOnly, c.getAllAttendance); // ?type=admin is further limited to the system admin in the controller
router.get("/:id", c.getAttendanceById); // ownership / role visibility checked in controller

module.exports = router;
