const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const { toDateString, isValidDateString, hoursBetween } = require("../utils/time");
const { ROLES, canListAttendanceType, canViewAttendanceOf } = require("../utils/roles");

// POST /api/attendance/check-in
// Employee id comes from the JWT (req.user), NEVER from the request body,
// so nobody can check in on behalf of someone else.
const checkIn = async (req, res, next) => {
  try {
    const now = new Date();
    const record = await Attendance.create({
      employee: req.user._id,
      date: toDateString(now),
      checkIn: now,
    });
    res.status(201).json({ message: "Checked in successfully", attendance: record });
  } catch (err) {
    // Unique index (employee + date) fired -> already checked in today.
    // This also covers two simultaneous requests: only one insert can win.
    if (err.code === 11000) {
      return res.status(409).json({ message: "You have already checked in today" });
    }
    next(err);
  }
};

// POST /api/attendance/check-out
const checkOut = async (req, res, next) => {
  try {
    const now = new Date();
    const date = toDateString(now);
    const record = await Attendance.findOne({ employee: req.user._id, date });

    if (!record) {
      return res.status(400).json({ message: "You cannot check out without checking in first" });
    }
    if (record.checkOut) {
      return res.status(409).json({ message: "You have already checked out today" });
    }
    if (now <= record.checkIn) {
      return res.status(400).json({ message: "Check-out time must be later than check-in time" });
    }

    const hours = hoursBetween(record.checkIn, now);
    // Atomic update: only succeeds if checkOut is STILL empty,
    // so two simultaneous check-outs cannot both succeed.
    const updated = await Attendance.findOneAndUpdate(
      { _id: record._id, checkOut: null },
      { checkOut: now, totalWorkingHours: hours },
      { new: true }
    );
    if (!updated) {
      return res.status(409).json({ message: "You have already checked out today" });
    }
    res.json({ message: "Checked out successfully", attendance: updated });
  } catch (err) {
    next(err);
  }
};

// GET /api/attendance/my-records?from=&to=&page=&limit=
const getMyRecords = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const filter = { employee: req.user._id };
    const { from, to } = req.query;
    if ((from && !isValidDateString(from)) || (to && !isValidDateString(to))) {
      return res.status(400).json({ message: "Dates must be in YYYY-MM-DD format" });
    }
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }
    const [records, total] = await Promise.all([
      Attendance.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
      Attendance.countDocuments(filter),
    ]);
    res.json({ records, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// GET /api/attendance?type=employee|admin&date=&search=&page=&limit=   (admin / system admin)
// type=employee (default): attendance of employees - system admin AND admin
// type=admin             : attendance of admins    - SYSTEM ADMIN ONLY
// The role check happens here on the server, so changing the URL cannot widen access.
// search matches employee name OR employee ID
const getAllAttendance = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const filter = {};

    const type = req.query.type === undefined ? "employee" : req.query.type;
    if (type !== "employee" && type !== "admin") {
      return res.status(400).json({ message: "type must be employee or admin" });
    }
    if (!canListAttendanceType(req.user.role, type)) {
      return res.status(403).json({ message: "Access denied: you cannot view admin attendance" });
    }

    if (req.query.date) {
      if (!isValidDateString(req.query.date)) {
        return res.status(400).json({ message: "Date must be in YYYY-MM-DD format" });
      }
      filter.date = req.query.date;
    }

    // Only records that belong to users of the requested role (soft-deleted users included,
    // because their history is kept). Optional name / ID search narrows it further.
    const ownerFilter = { role: type === "admin" ? ROLES.ADMIN : ROLES.EMPLOYEE };
    if (req.query.search) {
      const rx = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      ownerFilter.$or = [{ name: rx }, { employeeId: rx }];
    }
    const owners = await Employee.find(ownerFilter).select("_id");
    filter.employee = { $in: owners.map((m) => m._id) };

    const [records, total] = await Promise.all([
      Attendance.find(filter)
        .populate("employee", "employeeId name department designation role")
        .sort({ date: -1, checkIn: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Attendance.countDocuments(filter),
    ]);
    res.json({ records, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// GET /api/attendance/:id
//   employee -> own record only | admin -> own + employees' records | system admin -> everyone's
const getAttendanceById = async (req, res, next) => {
  try {
    const record = await Attendance.findById(req.params.id).populate(
      "employee",
      "employeeId name department designation role"
    );
    if (!record) return res.status(404).json({ message: "Attendance record not found" });
    if (!record.employee || !canViewAttendanceOf(req.user, record.employee)) {
      return res.status(403).json({ message: "You are not allowed to view this attendance record" });
    }
    res.json({ attendance: record });
  } catch (err) {
    next(err);
  }
};

module.exports = { checkIn, checkOut, getMyRecords, getAllAttendance, getAttendanceById };
