import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Spinner from "./components/Spinner";
import DashboardLayout from "./layouts/DashboardLayout";
import Login from "./pages/Login";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import AttendanceHistory from "./pages/AttendanceHistory";
import AdminDashboard from "./pages/AdminDashboard";
import EmployeeManagement from "./pages/EmployeeManagement";
import AttendanceManagement from "./pages/AttendanceManagement";
import SystemAdminDashboard from "./pages/SystemAdminDashboard";
import AdminManagement from "./pages/AdminManagement";
import AdminAttendance from "./pages/AdminAttendance";
import MyAttendance from "./pages/MyAttendance";
import { homeFor } from "./utils/roles";

// "/" sends you to the right place depending on login state and role
const Home = () => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner full />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeFor(user.role)} replace />;
};

const App = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />

    {/* Employee pages */}
    <Route
      element={
        <ProtectedRoute roles={["employee"]}>
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/dashboard" element={<EmployeeDashboard />} />
      <Route path="/attendance-history" element={<AttendanceHistory />} />
    </Route>

    {/* Admin only */}
    <Route
      element={
        <ProtectedRoute roles={["admin"]}>
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/admin" element={<AdminDashboard />} />
    </Route>

    {/* System Admin only */}
    <Route
      element={
        <ProtectedRoute roles={["system_admin"]}>
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/system-admin" element={<SystemAdminDashboard />} />
      <Route path="/system-admin/admin-attendance" element={<AdminAttendance />} />
    </Route>

    {/* Shared by Admin and System Admin */}
    <Route
      element={
        <ProtectedRoute roles={["admin", "system_admin"]}>
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/admin/employees" element={<EmployeeManagement />} />
      <Route path="/admin/admins" element={<AdminManagement />} />
      <Route path="/admin/attendance" element={<AttendanceManagement />} />
      <Route path="/my-attendance" element={<MyAttendance />} />
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
