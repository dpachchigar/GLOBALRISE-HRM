// Run once: npm run seed   (safe to run again)
// Creates - or safely upgrades - the permanent SYSTEM ADMIN account using
// ADMIN_EMAIL / ADMIN_PASSWORD from .env.
//   * no such account yet            -> create it as system_admin
//   * account exists as admin        -> upgrade it to system_admin (password untouched)
//   * already system_admin           -> make sure it is active, nothing else changes
//   * exists as a plain employee     -> refuse (never silently promote an employee)
//   * a DIFFERENT system_admin exists-> refuse (only one system admin is allowed)
require("dotenv").config();
const mongoose = require("mongoose");
const Employee = require("../models/Employee");

const run = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  await Employee.syncIndexes(); // ensures partial unique indexes (employeeId + system_admin) match schema

  const normalized = email.toLowerCase().trim();
  const existingSystemAdmin = await Employee.findOne({ role: "system_admin" });
  const existing = await Employee.findOne({ email: normalized });

  if (existingSystemAdmin && (!existing || !existing._id.equals(existingSystemAdmin._id))) {
    console.error(
      `A System Admin already exists (${existingSystemAdmin.email}). Only one is allowed, so ${normalized} was NOT changed.`
    );
    process.exitCode = 1;
  } else if (!existing) {
    await Employee.create({
      employeeId: "ADMIN001",
      name: "System Admin",
      email: normalized,
      password, // hashed automatically by the model
      department: "Administration",
      designation: "System Administrator",
      role: "system_admin",
    });
    console.log("System Admin created:", normalized);
  } else if (existing.role === "system_admin") {
    if (existing.isDeleted || !existing.isActive) {
      existing.isDeleted = false;
      existing.isActive = true;
      await existing.save();
      console.log("System Admin was inactive - re-activated:", normalized);
    } else {
      console.log("System Admin already exists:", normalized);
    }
  } else if (existing.role === "admin") {
    existing.role = "system_admin";
    existing.isDeleted = false;
    existing.isActive = true;
    await existing.save(); // password is not modified, so it is not re-hashed
    console.log("Existing admin upgraded to System Admin:", normalized);
  } else {
    console.error(`${normalized} belongs to an employee account. Refusing to promote it - use a different ADMIN_EMAIL.`);
    process.exitCode = 1;
  }
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
