// Role helpers shared by routing and layout. (The backend enforces the same rules;
// this file only decides where to send people and what to show.)
export const ROLES = { SYSTEM_ADMIN: "system_admin", ADMIN: "admin", EMPLOYEE: "employee" };
export const MANAGER_ROLES = [ROLES.SYSTEM_ADMIN, ROLES.ADMIN];

export const isManager = (role) => MANAGER_ROLES.includes(role);

// Home page for each role
export const homeFor = (role) =>
  role === ROLES.SYSTEM_ADMIN ? "/system-admin" : role === ROLES.ADMIN ? "/admin" : "/dashboard";

export const roleLabel = (role) =>
  role === ROLES.SYSTEM_ADMIN ? "System Administrator" : role === ROLES.ADMIN ? "Administrator" : "Employee";

// Sidebar entries per role: [path, label, iconName, exact?]
export const navFor = (role) => {
  if (role === ROLES.SYSTEM_ADMIN)
    return [
      ["/system-admin", "Dashboard", "grid", true],
      ["/admin/employees", "Employees", "users"],
      ["/admin/admins", "Admins", "shield"],
      ["/admin/attendance", "Employee Attendance", "calendar"],
      ["/system-admin/admin-attendance", "Admin Attendance", "calendar"],
      ["/my-attendance", "My Attendance", "clock"],
    ];
  if (role === ROLES.ADMIN)
    return [
      ["/admin", "Dashboard", "grid", true],
      ["/admin/employees", "Employees", "users"],
      ["/admin/admins", "Admins", "shield"],
      ["/admin/attendance", "Employee Attendance", "calendar"],
      ["/my-attendance", "My Attendance", "clock"],
    ];
  return [
    ["/dashboard", "Dashboard", "grid"],
    ["/attendance-history", "Attendance History", "clock"],
  ];
};
