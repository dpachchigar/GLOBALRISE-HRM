import EmployeeManagement from "./EmployeeManagement";

// Admin + System Admin: create / edit / deactivate / delete admin accounts.
// Same screen and API as Employee Management, filtered to admins.
const AdminManagement = () => <EmployeeManagement kind="admin" />;

export default AdminManagement;
