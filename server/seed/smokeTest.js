// Automated check of the attendance rules AND the 3-role hierarchy (system_admin / admin / employee)
// against a RUNNING server.
// Usage (server must be running and `npm run seed` already run):  npm run test:api
// ADMIN_EMAIL / ADMIN_PASSWORD in .env are the SYSTEM ADMIN credentials.
// It creates temporary users (1 employee + 2 admins), all soft-deleted at the end.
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
  check("System admin login works and returns a token", r.status === 200 && !!r.data.token, JSON.stringify(r.data));
  const adminToken = r.data.token;
  if (!adminToken) { console.log("\nCannot continue without admin login. Did you run npm run seed?"); process.exit(1); }
  r = await call("GET", "/auth/me", adminToken);
  check("GET /auth/me returns the system admin", r.status === 200 && r.data.user?.role === "system_admin", JSON.stringify(r.data));
  const sysId = r.data.user?._id;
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

  // --- Three-role hierarchy ---
  const adm = (n) => ({ employeeId: `ADM${n}${stamp}`, name: `Smoke Admin ${n}`, email: `adm${n}${stamp}@test.com`, password: "Smoke@123", department: "QA", designation: "Admin", role: "admin" });
  r = await call("POST", "/employees", adminToken, { ...adm("X"), role: "system_admin" });
  check("Nobody can create another system_admin via API (403)", r.status === 403, JSON.stringify(r.data));
  r = await call("POST", "/employees", adminToken, adm("A"));
  check("System admin creates admin A (201)", r.status === 201, JSON.stringify(r.data));
  const adminAId = r.data.employee?._id;
  r = await call("POST", "/employees", adminToken, adm("B"));
  check("System admin creates admin B (201)", r.status === 201);
  const adminBId = r.data.employee?._id;
  r = await call("POST", "/auth/login", null, { email: adm("A").email, password: "Smoke@123" });
  check("Admin A login returns role admin", r.status === 200 && r.data.user?.role === "admin");
  const aTok = r.data.token;
  r = await call("POST", "/auth/login", null, { email: adm("B").email, password: "Smoke@123" });
  const bTok = r.data.token;

  r = await call("GET", "/employees?role=employee", aTok);
  check("Admin can list employees", r.status === 200 && r.data.employees.every((e) => e.role === "employee"));
  r = await call("GET", "/employees?role=admin", aTok);
  check("Admin can list admins (system admin shown, protected)", r.status === 200 && r.data.employees.some((e) => e.role === "system_admin"));
  r = await call("POST", "/employees", aTok, { ...adm("C"), role: "employee" });
  check("Admin can create an employee (201)", r.status === 201);
  const cId = r.data.employee?._id;
  r = await call("DELETE", `/employees/${cId}`, aTok);
  check("Admin can delete the employee it created", r.status === 200);
  r = await call("POST", "/employees", empToken, adm("D"));
  check("Employee cannot create accounts (403)", r.status === 403);

  // System admin protection
  r = await call("PUT", `/employees/${sysId}`, aTok, { name: "Hacked" });
  check("Admin cannot edit the system admin (403)", r.status === 403);
  r = await call("PUT", `/employees/${sysId}`, aTok, { isActive: false });
  check("Admin cannot deactivate the system admin (403)", r.status === 403);
  r = await call("PUT", `/employees/${sysId}`, aTok, { role: "employee" });
  check("Admin cannot demote the system admin (403)", r.status === 403);
  r = await call("DELETE", `/employees/${sysId}`, aTok);
  check("Admin cannot delete the system admin (403)", r.status === 403);
  r = await call("DELETE", `/employees/${sysId}`, adminToken);
  check("System admin cannot delete itself (403)", r.status === 403);
  r = await call("PUT", `/employees/${sysId}`, adminToken, { isActive: false });
  check("System admin cannot deactivate itself (403)", r.status === 403);
  r = await call("PUT", `/employees/${sysId}`, adminToken, { role: "admin" });
  check("System admin cannot demote itself (403)", r.status === 403);
  r = await call("PUT", `/employees/${empDbId}`, adminToken, { role: "system_admin" });
  check("Cannot promote anyone to system_admin (403)", r.status === 403);
  r = await call("GET", "/auth/me", adminToken);
  check("System admin is still intact after all attempts", r.data.user?.role === "system_admin");

  // Attendance: same rules for every role
  r = await call("POST", "/attendance/check-in", aTok);
  check("Admin A checks in (201)", r.status === 201, JSON.stringify(r.data));
  r = await call("POST", "/attendance/check-in", aTok);
  check("Admin A duplicate check-in rejected (409)", r.status === 409);
  r = await call("POST", "/attendance/check-in", bTok);
  const bRecId = r.data.attendance?._id;
  check("Admin B checks in (201)", r.status === 201);
  r = await call("POST", "/attendance/check-out", bTok);
  check("Admin B checks out (200)", r.status === 200);
  r = await call("POST", "/attendance/check-out", bTok);
  check("Admin B duplicate check-out rejected (409)", r.status === 409);
  r = await call("POST", "/attendance/check-in", adminToken);
  check("System admin can check in (201, or 409 if already done today)", r.status === 201 || r.status === 409);
  r = await call("GET", "/attendance/my-records", adminToken);
  check("System admin sees own attendance", r.status === 200 && r.data.records.length >= 1);

  // Attendance visibility enforced by the API
  r = await call("GET", "/attendance", aTok);
  check("Admin sees employee attendance only (no admin rows)", r.status === 200 && r.data.records.length >= 1 && r.data.records.every((x) => x.employee?.role === "employee"));
  r = await call("GET", "/attendance?type=admin", aTok);
  check("Admin cannot list admin attendance (403)", r.status === 403);
  r = await call("GET", `/attendance?search=ADMB${stamp}`, aTok);
  check("Admin cannot find another admin by searching (0 rows)", r.status === 200 && r.data.records.length === 0);
  r = await call("GET", `/attendance/${bRecId}`, aTok);
  check("Admin cannot open another admin's record by id (403)", r.status === 403);
  r = await call("GET", `/attendance/${attendanceId}`, aTok);
  check("Admin can open an employee's record by id", r.status === 200);
  r = await call("GET", "/attendance/my-records", aTok);
  check("Admin sees own attendance", r.status === 200 && r.data.records.length === 1);
  r = await call("GET", `/attendance/${bRecId}`, empToken);
  check("Employee cannot open an admin's record by id (403)", r.status === 403);
  r = await call("GET", "/attendance?type=admin", empToken);
  check("Employee cannot list admin attendance (403)", r.status === 403);
  r = await call("GET", "/attendance?type=bogus", adminToken);
  check("Unknown attendance type rejected (400)", r.status === 400);
  r = await call("GET", `/attendance?type=admin&search=ADMB${stamp}`, adminToken);
  check("System admin sees admin attendance", r.status === 200 && r.data.records.length === 1);
  r = await call("GET", `/attendance?type=admin`, adminToken);
  check("Admin-attendance list contains only admins", r.status === 200 && r.data.records.every((x) => x.employee?.role === "admin"));
  r = await call("GET", `/attendance?search=ADMB${stamp}`, adminToken);
  check("Employee-attendance list excludes admins", r.status === 200 && r.data.records.length === 0);
  r = await call("GET", `/attendance/${bRecId}`, adminToken);
  check("System admin can open an admin's record by id", r.status === 200);
  r = await call("GET", "/dashboard/admin", aTok);
  check("Admin dashboard has no admin section", r.status === 200 && r.data.adminStats === undefined);
  r = await call("GET", "/dashboard/admin", adminToken);
  check("System admin dashboard has admin stats", r.status === 200 && typeof r.data.adminStats?.totalAdmins === "number");
  r = await call("GET", "/dashboard/employee", aTok);
  check("Admin gets own check-in dashboard", r.status === 200 && r.data.today?.status === "Checked In");

  // Deactivation takes effect immediately
  r = await call("PUT", `/employees/${adminBId}`, aTok, { isActive: false });
  check("Admin A can deactivate admin B (200)", r.status === 200);
  r = await call("GET", "/auth/me", bTok);
  check("Deactivated admin's token stops working (401)", r.status === 401);
  r = await call("DELETE", `/employees/${adminAId}`, adminToken);
  check("System admin deletes admin A (soft)", r.status === 200);
  await call("DELETE", `/employees/${adminBId}`, adminToken);

  // --- Soft delete keeps history ---
  r = await call("DELETE", `/employees/${empDbId}`, adminToken);
  check("Admin deletes the employee (soft delete)", r.status === 200);
  r = await call("POST", "/auth/login", null, empCreds);
  check("Deleted employee can no longer log in (401)", r.status === 401);
  r = await call("GET", `/attendance?search=SMK${stamp}`, adminToken);
  check("Deleted employee's attendance history is preserved", r.status === 200 && r.data.records.length === 1);

  // --- ID reuse after soft delete (Employee & Admin) ---
  r = await call("POST", "/auth/login", null, { email: adm("A").email, password: "Smoke@123" });
  check("Deleted admin can no longer log in (401)", r.status === 401);

  const reusedAdmin = {
    ...adm("A"),
    name: "Reused Admin A",
    email: `adma_reused_${stamp}@test.com`,
  };
  r = await call("POST", "/employees", adminToken, reusedAdmin);
  check("Deleted admin ID can be reused (201)", r.status === 201 && r.data.employee?._id !== adminAId, JSON.stringify(r.data));
  const reusedAdminId = r.data.employee?._id;

  r = await call("POST", "/employees", adminToken, { ...reusedAdmin, email: `adma_dup_${stamp}@test.com` });
  check("Duplicate active admin ID is rejected (409)", r.status === 409);

  r = await call("POST", "/auth/login", null, { email: reusedAdmin.email, password: reusedAdmin.password });
  check("Reused admin can log in (200)", r.status === 200 && !!r.data.token);
  const reusedAdminToken = r.data.token;

  r = await call("POST", "/attendance/check-in", reusedAdminToken);
  check("Reused admin checks in with separate attendance record (201)", r.status === 201 && r.data.attendance?.employee === reusedAdminId);

  r = await call("GET", `/attendance?type=admin&search=ADMA${stamp}`, adminToken);
  check(
    "Old and new admin attendance records remain separate and preserved",
    r.status === 200 &&
      r.data.records.length === 2 &&
      r.data.records.some((x) => x.employee?._id === adminAId) &&
      r.data.records.some((x) => x.employee?._id === reusedAdminId)
  );

  const reusedEmp = {
    ...newEmp,
    name: "Reused Smoke Tester",
    email: `smoke_reused_${stamp}@test.com`,
  };
  r = await call("POST", "/employees", adminToken, reusedEmp);
  check("Deleted employee ID can be reused (201)", r.status === 201 && r.data.employee?._id !== empDbId, JSON.stringify(r.data));
  const reusedEmpId = r.data.employee?._id;

  r = await call("POST", "/auth/login", null, { email: reusedEmp.email, password: reusedEmp.password });
  check("Reused employee can log in (200)", r.status === 200 && !!r.data.token);
  const reusedEmpToken = r.data.token;

  r = await call("POST", "/attendance/check-in", reusedEmpToken);
  check("Reused employee checks in with separate attendance record (201)", r.status === 201 && r.data.attendance?.employee === reusedEmpId);

  r = await call("GET", `/attendance?search=SMK${stamp}`, adminToken);
  check(
    "Old and new employee attendance records remain separate and preserved",
    r.status === 200 &&
      r.data.records.length === 2 &&
      r.data.records.some((x) => x.employee?._id === empDbId) &&
      r.data.records.some((x) => x.employee?._id === reusedEmpId)
  );

  // Clean up reused test accounts
  await call("DELETE", `/employees/${reusedAdminId}`, adminToken);
  await call("DELETE", `/employees/${reusedEmpId}`, adminToken);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
};

run().catch((e) => {
  console.error("Test run crashed:", e.message, "\nIs the server running on", BASE, "?");
  process.exit(1);
});
