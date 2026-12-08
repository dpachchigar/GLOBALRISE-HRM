const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const { toDateString, TIMEZONE } = require("../utils/time");
const { ROLES } = require("../utils/roles");

// GET /api/dashboard/admin   (all numbers computed live from MongoDB)
// Admin: employee numbers only.  System Admin: the same PLUS an admin section.
// Admin attendance is never counted in the employee numbers, so admins cannot
// learn anything about other admins from this endpoint.
const adminDashboard = async (req, res, next) => {
  try {
    const today = toDateString();
    const staffFilter = { role: ROLES.EMPLOYEE, isDeleted: false, isActive: true };

    const activeStaff = await Employee.find(staffFilter).select("_id");
    const staffIds = activeStaff.map((e) => e._id);
    const totalEmployees = staffIds.length;

    // every user with the employee role (even inactive/deleted) - limits all history below
    const employeeIds = (await Employee.find({ role: ROLES.EMPLOYEE }).select("_id")).map((e) => e._id);

    const todayRecords = await Attendance.find({ date: today, employee: { $in: staffIds } });
    const presentEmployees = todayRecords.length;
    const absentEmployees = totalEmployees - presentEmployees;
    const notCheckedOut = todayRecords.filter((r) => !r.checkOut).length;

    // Last 7 days overview (present count per day)
    const days = [];
    for (let i = 6; i >= 0; i--) {
      days.push(toDateString(new Date(Date.now() - i * 864e5)));
    }
    const perDay = await Attendance.aggregate([
      { $match: { date: { $in: days }, employee: { $in: employeeIds } } },
      { $group: { _id: "$date", present: { $sum: 1 } } },
    ]);
    const overview = days.map((d) => {
      const found = perDay.find((p) => p._id === d);
      return { date: d, present: found ? found.present : 0 };
    });

    const recentActivity = await Attendance.find({ employee: { $in: employeeIds } })
      .populate("employee", "employeeId name department")
      .sort({ updatedAt: -1 })
      .limit(8);

    // Employee summary: total days present + hours worked this month
    const monthPrefix = today.slice(0, 7);
    const summary = await Attendance.aggregate([
      { $match: { date: { $regex: `^${monthPrefix}` }, employee: { $in: employeeIds } } },
      { $group: { _id: "$employee", daysPresent: { $sum: 1 }, totalHours: { $sum: "$totalWorkingHours" } } },
      { $sort: { daysPresent: -1 } },
      { $limit: 10 },
      { $lookup: { from: "employees", localField: "_id", foreignField: "_id", as: "emp" } },
      { $unwind: "$emp" },
      {
        $project: {
          daysPresent: 1,
          totalHours: { $round: ["$totalHours", 2] },
          name: "$emp.name",
          employeeId: "$emp.employeeId",
        },
      },
    ]);

    const payload = {
      date: today,
      timezone: TIMEZONE,
      stats: { totalEmployees, presentEmployees, absentEmployees, notCheckedOut },
      overview,
      recentActivity,
      employeeSummary: summary,
    };

    // Admin section - ONLY for the System Admin
    if (req.user.role === ROLES.SYSTEM_ADMIN) {
      const activeAdmins = await Employee.find({ role: ROLES.ADMIN, isDeleted: false, isActive: true }).select("_id");
      const adminIds = (await Employee.find({ role: ROLES.ADMIN }).select("_id")).map((e) => e._id);
      const todayAdminRecords = await Attendance.find({
        date: today,
        employee: { $in: activeAdmins.map((a) => a._id) },
      });
      payload.adminStats = {
        totalAdmins: activeAdmins.length,
        presentAdmins: todayAdminRecords.length,
        absentAdmins: activeAdmins.length - todayAdminRecords.length,
        notCheckedOut: todayAdminRecords.filter((r) => !r.checkOut).length,
      };
      payload.adminRecentActivity = await Attendance.find({ employee: { $in: adminIds } })
        .populate("employee", "employeeId name department")
        .sort({ updatedAt: -1 })
        .limit(8);
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
};

// GET /api/dashboard/employee   (only the logged-in employee's own data)
const employeeDashboard = async (req, res, next) => {
  try {
    const today = toDateString();
    const todayRecord = await Attendance.findOne({ employee: req.user._id, date: today });

    let todayStatus = "Not Checked In";
    if (todayRecord) todayStatus = todayRecord.checkOut ? "Checked Out" : "Checked In";

    const monthPrefix = today.slice(0, 7);
    const monthRecords = await Attendance.find({
      employee: req.user._id,
      date: { $regex: `^${monthPrefix}` },
    });
    const monthHours = monthRecords.reduce((s, r) => s + r.totalWorkingHours, 0);

    res.json({
      date: today,
      timezone: TIMEZONE,
      employee: {
        name: req.user.name,
        employeeId: req.user.employeeId,
        department: req.user.department,
        designation: req.user.designation,
      },
      today: {
        status: todayStatus,
        checkIn: todayRecord ? todayRecord.checkIn : null,
        checkOut: todayRecord ? todayRecord.checkOut : null,
        totalWorkingHours: todayRecord ? todayRecord.totalWorkingHours : 0,
      },
      month: { daysPresent: monthRecords.length, totalHours: Math.round(monthHours * 100) / 100 },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { adminDashboard, employeeDashboard };
