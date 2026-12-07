const router = require("express").Router();
const c = require("../controllers/attendanceController");
const { protect, adminOnly } = require("../middleware/auth");

router.use(protect);

router.post("/check-in", c.checkIn);
router.post("/check-out", c.checkOut);
router.get("/my-records", c.getMyRecords); // must stay above "/:id"
router.get("/", adminOnly, c.getAllAttendance);
router.get("/:id", c.getAttendanceById); // ownership checked in controller

module.exports = router;
