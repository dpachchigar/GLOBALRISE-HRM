// Unit tests for the role rules (no database or server needed): npm run test:roles
const test = require("node:test");
const assert = require("node:assert");
const R = require("../utils/roles");

const sys = { _id: "1", role: "system_admin", email: "root@x.com", employeeId: "ADMIN001" };
const adminA = { _id: "2", role: "admin", email: "a@x.com", employeeId: "A1" };
const adminB = { _id: "3", role: "admin", email: "b@x.com", employeeId: "A2" };
const emp = { _id: "4", role: "employee", email: "e@x.com", employeeId: "E1" };
const emp2 = { _id: "5", role: "employee", email: "e2@x.com", employeeId: "E2" };
const code = (r) => (r ? r.status : null);

test("create: only managers, and never a system_admin", () => {
  assert.strictEqual(code(R.guardCreate(sys, { role: "admin" })), null);
  assert.strictEqual(code(R.guardCreate(adminA, { role: "admin" })), null);
  assert.strictEqual(code(R.guardCreate(adminA, { role: "employee" })), null);
  assert.strictEqual(code(R.guardCreate(sys, { role: "system_admin" })), 403);
  assert.strictEqual(code(R.guardCreate(adminA, { role: "system_admin" })), 403);
  assert.strictEqual(code(R.guardCreate(emp, { role: "employee" })), 403);
});

test("update: admin cannot modify the System Admin in any way", () => {
  for (const body of [{ name: "Hacked" }, { isActive: false }, { role: "employee" }, { password: "newpass1" }, {}]) {
    assert.strictEqual(code(R.guardUpdate(adminA, sys, body)), 403, JSON.stringify(body));
    assert.strictEqual(code(R.guardUpdate(emp, sys, body)), 403);
  }
});

test("update: System Admin may edit own profile but not identity/role/status", () => {
  assert.strictEqual(code(R.guardUpdate(sys, sys, { name: "New", department: "HR", password: "abcdef" })), null);
  // form re-sends unchanged values: allowed
  assert.strictEqual(code(R.guardUpdate(sys, sys, { role: "system_admin", isActive: true, email: "ROOT@x.com ", employeeId: "admin001" })), null);
  assert.strictEqual(code(R.guardUpdate(sys, sys, { role: "admin" })), 403);
  assert.strictEqual(code(R.guardUpdate(sys, sys, { isActive: false })), 403);
  assert.strictEqual(code(R.guardUpdate(sys, sys, { email: "other@x.com" })), 403);
  assert.strictEqual(code(R.guardUpdate(sys, sys, { employeeId: "ZZ9" })), 403);
});

test("update: managers manage employees and admins, nobody can mint a system_admin", () => {
  assert.strictEqual(code(R.guardUpdate(sys, adminA, { isActive: false })), null);
  assert.strictEqual(code(R.guardUpdate(sys, emp, { role: "admin" })), null);
  assert.strictEqual(code(R.guardUpdate(adminA, adminB, { isActive: false, role: "employee" })), null);
  assert.strictEqual(code(R.guardUpdate(adminA, emp, { role: "admin" })), null);
  assert.strictEqual(code(R.guardUpdate(adminA, emp, { role: "system_admin" })), 403);
  assert.strictEqual(code(R.guardUpdate(sys, emp, { role: "system_admin" })), 403);
  assert.strictEqual(code(R.guardUpdate(emp, emp2, { name: "x" })), 403);
});

test("update: a manager cannot deactivate or re-role themselves", () => {
  assert.strictEqual(code(R.guardUpdate(adminA, adminA, { isActive: false })), 400);
  assert.strictEqual(code(R.guardUpdate(adminA, adminA, { role: "employee" })), 400);
  assert.strictEqual(code(R.guardUpdate(adminA, adminA, { role: "admin", name: "Me" })), null);
});

test("delete: System Admin can never be deleted; no self-delete; employees cannot delete", () => {
  assert.strictEqual(code(R.guardDelete(adminA, sys)), 403);
  assert.strictEqual(code(R.guardDelete(sys, sys)), 403);
  assert.strictEqual(code(R.guardDelete(emp, sys)), 403);
  assert.strictEqual(code(R.guardDelete(adminA, adminA)), 400);
  assert.strictEqual(code(R.guardDelete(adminA, adminB)), null);
  assert.strictEqual(code(R.guardDelete(sys, adminA)), null);
  assert.strictEqual(code(R.guardDelete(emp, emp2)), 403);
});

test("writableFields: system admin record exposes profile fields only", () => {
  assert.deepStrictEqual(R.writableFields(sys), ["name", "department", "designation", "password"]);
  assert.ok(R.writableFields(emp).includes("role") && R.writableFields(emp).includes("isActive"));
});

test("attendance list types", () => {
  assert.ok(R.canListAttendanceType("system_admin", "employee"));
  assert.ok(R.canListAttendanceType("system_admin", "admin"));
  assert.ok(R.canListAttendanceType("admin", "employee"));
  assert.ok(!R.canListAttendanceType("admin", "admin"));
  assert.ok(!R.canListAttendanceType("employee", "employee"));
  assert.ok(!R.canListAttendanceType("employee", "admin"));
  assert.ok(!R.canListAttendanceType("system_admin", "bogus"));
});

test("attendance single-record visibility", () => {
  // own
  for (const u of [sys, adminA, emp]) assert.ok(R.canViewAttendanceOf(u, u));
  // system admin sees all
  assert.ok(R.canViewAttendanceOf(sys, adminA) && R.canViewAttendanceOf(sys, emp));
  // admin: employees yes, other admins no
  assert.ok(R.canViewAttendanceOf(adminA, emp));
  assert.ok(!R.canViewAttendanceOf(adminA, adminB));
  assert.ok(!R.canViewAttendanceOf(adminA, sys));
  // employee: nobody else
  assert.ok(!R.canViewAttendanceOf(emp, emp2));
  assert.ok(!R.canViewAttendanceOf(emp, adminA));
  assert.ok(!R.canViewAttendanceOf(emp, sys));
});
