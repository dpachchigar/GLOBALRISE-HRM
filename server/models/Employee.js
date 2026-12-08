const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const employeeSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    department: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    role: { type: String, enum: ["system_admin", "admin", "employee"], default: "employee" },
    isActive: { type: Boolean, default: true },
    // Soft delete: the record stays so old attendance still has an owner
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Only ONE system_admin may ever exist (enforced by MongoDB itself, not just by code)
employeeSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: "system_admin" } });

// Allow reusing an employeeId after soft deletion, while keeping active IDs unique
employeeSchema.index(
  { employeeId: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

// Hash the password automatically whenever it is new or changed
employeeSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

employeeSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model("Employee", employeeSchema);
