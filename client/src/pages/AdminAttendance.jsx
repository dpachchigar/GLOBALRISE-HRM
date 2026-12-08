import AttendanceManagement from "./AttendanceManagement";

// System Admin only: attendance of all admin accounts (backend: GET /api/attendance?type=admin)
const AdminAttendance = () => <AttendanceManagement type="admin" />;

export default AdminAttendance;
