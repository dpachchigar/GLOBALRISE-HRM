// Run once: npm run seed
// Creates the default admin using ADMIN_EMAIL / ADMIN_PASSWORD from .env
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
  const existing = await Employee.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log("Admin already exists:", email);
  } else {
    await Employee.create({
      employeeId: "ADMIN001",
      name: "System Admin",
      email,
      password, // hashed automatically by the model
      department: "Administration",
      designation: "HR Admin",
      role: "admin",
    });
    console.log("Admin created:", email);
  }
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
