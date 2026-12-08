// ROLE RULES - the single place that decides who may do what.
// Pure functions (no database, no Express) so they are easy to unit-test.
//
//   system_admin : the one permanent, protected account (created by the seed script)
//   admin        : manages employees and other admins; cannot touch the system_admin
//   employee     : only their own attendance
const ROLES = { SYSTEM_ADMIN: "system_admin", ADMIN: "admin", EMPLOYEE: "employee" };
const MANAGER_ROLES = [ROLES.SYSTEM_ADMIN, ROLES.ADMIN];
// Roles that can be given to an account through the API (system_admin never can)
const ASSIGNABLE_ROLES = [ROLES.ADMIN, ROLES.EMPLOYEE];

const PROTECTED_MSG = "The System Admin account is protected and cannot be changed";

const isManager = (role) => MANAGER_ROLES.includes(role);
const sameUser = (a, b) => String(a._id) === String(b._id);
const deny = (status, message) => ({ status, message });

// ---------- Account management ----------
// Each guard returns null when allowed, or { status, message } when refused.

const guardCreate = (actor, body = {}) => {
  if (!isManager(actor.role)) return deny(403, "Access denied");
  if (body.role === ROLES.SYSTEM_ADMIN) return deny(403, "The System Admin role cannot be assigned");
  return null;
};

const guardUpdate = (actor, target, body = {}) => {
  if (!isManager(actor.role)) return deny(403, "Access denied");
  const self = sameUser(actor, target);

  if (target.role === ROLES.SYSTEM_ADMIN) {
    // Nobody except the System Admin themselves may touch this account...
    if (!self) return deny(403, PROTECTED_MSG);
    // ...and even they may only change profile fields (name, department,
    // designation, password). Identity, role and status are locked.
    const changesLocked =
      (body.role !== undefined && body.role !== ROLES.SYSTEM_ADMIN) ||
      (body.isActive !== undefined && body.isActive !== true) ||
      (body.email !== undefined && String(body.email).trim().toLowerCase() !== target.email) ||
      (body.employeeId !== undefined && String(body.employeeId).trim().toUpperCase() !== target.employeeId);
    return changesLocked ? deny(403, PROTECTED_MSG) : null;
  }

  if (body.role === ROLES.SYSTEM_ADMIN) return deny(403, "The System Admin role cannot be assigned");
  // Stop a manager from locking themselves out or changing their own role
  if (self && (body.isActive === false || (body.role !== undefined && body.role !== target.role))) {
    return deny(400, "You cannot deactivate or change the role of your own account");
  }
  return null;
};

const guardDelete = (actor, target) => {
  if (!isManager(actor.role)) return deny(403, "Access denied");
  if (target.role === ROLES.SYSTEM_ADMIN) return deny(403, PROTECTED_MSG);
  if (sameUser(actor, target)) return deny(400, "You cannot delete your own account");
  return null;
};

// Fields a manager may write. The System Admin's own record only allows profile fields.
const writableFields = (target) =>
  target.role === ROLES.SYSTEM_ADMIN
    ? ["name", "department", "designation", "password"]
    : ["employeeId", "name", "email", "department", "designation", "role", "isActive", "password"];

// ---------- Attendance visibility ----------
// type "employee" = list of employee attendance, "admin" = list of admin attendance
const canListAttendanceType = (actorRole, type) => {
  if (type === "employee") return isManager(actorRole);
  if (type === "admin") return actorRole === ROLES.SYSTEM_ADMIN;
  return false;
};

// May `actor` read one attendance record whose owner is { _id, role }?
const canViewAttendanceOf = (actor, owner) => {
  if (sameUser(actor, owner)) return true; // everybody sees their own
  if (actor.role === ROLES.SYSTEM_ADMIN) return true; // employees + admins
  if (actor.role === ROLES.ADMIN) return owner.role === ROLES.EMPLOYEE; // never other admins
  return false;
};

module.exports = {
  ROLES, MANAGER_ROLES, ASSIGNABLE_ROLES, PROTECTED_MSG,
  isManager, guardCreate, guardUpdate, guardDelete, writableFields,
  canListAttendanceType, canViewAttendanceOf,
};
