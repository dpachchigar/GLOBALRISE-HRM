import AdminDashboard from "./AdminDashboard";

// System Admin home: the admin dashboard plus an admin-attendance section
// (the backend adds that section only when the caller is the System Admin).
const SystemAdminDashboard = () => <AdminDashboard title="System Admin Dashboard" />;

export default SystemAdminDashboard;
