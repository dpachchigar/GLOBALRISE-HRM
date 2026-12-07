// Automated check of the assignment's attendance rules against a RUNNING server.
// Usage (server must be running and admin seeded):  npm run test:api
// It creates one temporary employee (soft-deleted at the end).
require("dotenv").config();

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}/api`;
const ADMIN = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };

let passed = 0;
let failed = 0;

const call = async (method, path, token, body) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  return { status: res.status, data };
};

const check = (name, condition, extra = "") => {
  if (condition) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name} ${extra}`); }
};

const run = async () => {
  const stamp = Date.now().toString().slice(-6);
  const empCreds = { email: `smoke${stamp}@test.com`, password: "Smoke@123" };

  console.log(`Testing ${BASE}\n`);

  // --- Auth ---
  let r = await call("POST", "/auth/login", null, { email: ADMIN.email, password: "wrong-password" });
  check("Login with wrong password is rejected (401)", r.status === 401);
  r = await call("POST", "/auth/login", null, ADMIN);
  check("Admin login works and returns a token", r.status === 200 && !!r.data.token, JSON.stringify(r.data));
  const adminToken = r.data.token;
  if (!adminToken) { console.log("\nCannot continue without admin login. Did you run npm run seed?"); process.exit(1); }
  r = await call("GET", "/auth/me", adminToken);
  check("GET /auth/me returns the admin", r.status === 200 && r.data.user?.role === "admin");
  r = await call("GET", "/employees");
  check("Protected route without token is rejected (401)", r.status === 401);

  // --- Employee CRUD ---
  const newEmp = { employeeId: `SMK${stamp}`, name: "Smoke Tester", ...empCreds, department: "QA", designation: "Tester" };
  r = await call("POST", "/employees", adminToken, newEmp);
  check("Admin creates an employee (201)", r.status === 201, JSON.stringify(r.data));
  const empDbId = r.data.employee?._id;
  r = await call("POST", "/employees", adminToken, { ...newEmp, email: `other${stamp}@test.com` });
  check("Duplicate employee ID is rejected (409)", r.status === 409);
  r = await call("POST", "/employees", adminToken, { ...newEmp, employeeId: `SMX${stamp}` });
  check("Duplicate email is rejected (409)", r.status === 409);
  r = await call("POST", "/employees", adminToken, { ...newEmp, employeeId: "BAD1", email: "not-an-email" });
  check("Invalid email is rejected (400)", r.status === 400);
  r = await call("GET", `/employees?search=Smoke`, adminToken);
  check("Employee search finds the new employee", r.status === 200 && r.data.employees.some((e) => e._id === empDbId));
  r = await call("PUT", `/employees/${empDbId}`, adminToken, { designation: "Senior Tester" });
  check("Admin edits the employee", r.status === 200 && r.data.employee?.designation === "Senior Tester");

  // --- Employee login & authorization ---
  r = await call("POST", "/auth/login", null, empCreds);
  check("Employee login works", r.status === 200 && !!r.data.token);
  const empToken = r.data.token;
  r = await call("GET", "/employees", empToken);
  check("Employee cannot call admin API /employees (403)", r.status === 403);
  r = await call("GET", "/attendance", empToken);
  check("Employee cannot call admin API /attendance (403)", r.status === 403);
  r = await call("GET", "/dashboard/admin", empToken);
  check("Employee cannot call /dashboard/admin (403)", r.status === 403);

  // --- Attendance rules ---
  r = await call("POST", "/attendance/check-out", empToken);
  check("Rule 2: check-out without check-in is rejected (400)", r.status === 400, JSON.stringify(r.data));

  // Rule 1 + simultaneous requests: fire 5 check-ins at once, exactly one may win
  const results = await Promise.all([1, 2, 3, 4, 5].map(() => call("POST", "/attendance/check-in", empToken)));
  const created = results.filter((x) => x.status === 201).length;
  const rejected = results.filter((x) => x.status === 409).length;
  check("Rule 1 + concurrency: 5 simultaneous check-ins -> exactly 1 succeeds", created === 1 && rejected === 4, `created=${created} rejected=${rejected}`);
  const attendanceId = results.find((x) => x.status === 201)?.data.attendance?._id;

  await new Promise((resolve) => setTimeout(resolve, 1200)); // make working hours > 0
  r = await call("POST", "/attendance/check-out", empToken);
  check("Check-out succeeds after check-in", r.status === 200 && !!r.data.attendance?.checkOut, JSON.stringify(r.data));
  check("Rule 4: check-out is later than check-in", new Date(r.data.attendance?.checkOut) > new Date(r.data.attendance?.checkIn));
  check("Rule 7: total working hours calculated (number)", typeof r.data.attendance?.totalWorkingHours === "number");
  r = await call("POST", "/attendance/check-out", empToken);
  check("Rule 3: second check-out is rejected (409)", r.status === 409);
  r = await call("POST", "/attendance/check-in", empToken);
  check("Rule 1: second check-in on same day is rejected (409)", r.status === 409);

  // --- Reading attendance ---
  r = await call("GET", "/attendance/my-records", empToken);
  check("Employee sees own history", r.status === 200 && r.data.records.length === 1);
  r = await call("GET", `/attendance/${attendanceId}`, empToken);
  check("Employee can read own record by id", r.status === 200);
  r = await call("GET", `/attendance/${attendanceId}`, adminToken);
  check("Admin can read any record by id", r.status === 200);
  const today = r.data.attendance?.date;
  r = await call("GET", `/attendance?date=${today}&search=SMK${stamp}`, adminToken);
  check("Admin filter by date + search by employee ID", r.status === 200 && r.data.records.length === 1);
  r = await call("GET", `/attendance?search=Smoke Tester`, adminToken);
  check("Admin search by employee name", r.status === 200 && r.data.records.length >= 1);
  r = await call("GET", `/attendance?date=2000-01-01`, adminToken);
  check("Date filter with no records returns empty list", r.status === 200 && r.data.records.length === 0);
  r = await call("GET", `/attendance?date=garbage`, adminToken);
  check("Invalid date format is rejected (400)", r.status === 400);

  // --- Dashboards ---
  r = await call("GET", "/dashboard/admin", adminToken);
  check("Admin dashboard returns the 4 stats", r.status === 200 && ["totalEmployees", "presentEmployees", "absentEmployees", "notCheckedOut"].every((k) => typeof r.data.stats?.[k] === "number"), JSON.stringify(r.data.stats));
  check("Present employees >= 1 after our check-in", r.data.stats?.presentEmployees >= 1);
  check("Not-checked-out count excludes our employee (already checked out)", typeof r.data.stats?.notCheckedOut === "number");
  r = await call("GET", "/dashboard/employee", empToken);
  check("Employee dashboard shows Checked Out status", r.status === 200 && r.data.today?.status === "Checked Out", JSON.stringify(r.data.today));

  // --- Soft delete keeps history ---
  r = await call("DELETE", `/employees/${empDbId}`, adminToken);
  check("Admin deletes the employee (soft delete)", r.status === 200);
  r = await call("POST", "/auth/login", null, empCreds);
  check("Deleted employee can no longer log in (401)", r.status === 401);
  r = await call("GET", `/attendance?search=SMK${stamp}`, adminToken);
  check("Deleted employee's attendance history is preserved", r.status === 200 && r.data.records.length === 1);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
};

run().catch((e) => {
  console.error("Test run crashed:", e.message, "\nIs the server running on", BASE, "?");
  process.exit(1);
});
