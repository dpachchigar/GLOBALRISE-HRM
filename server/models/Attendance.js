const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD in Asia/Kolkata
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, default: null },
    totalWorkingHours: { type: Number, default: 0 },
    status: { type: String, enum: ["Present"], default: "Present" },
  },
  { timestamps: true }
);

// One record per employee per day. This index is what stops duplicate
// check-ins even when two requests arrive at the exact same moment.
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
