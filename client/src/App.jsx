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

// "/" sends you to the right place depending on login state and role
const Home = () => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner full />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
};

const App = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />

    {/* Employee pages */}
    <Route
      element={
        <ProtectedRoute role="employee">
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/dashboard" element={<EmployeeDashboard />} />
      <Route path="/attendance-history" element={<AttendanceHistory />} />
    </Route>

    {/* Admin pages */}
    <Route
      element={
        <ProtectedRoute role="admin">
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/employees" element={<EmployeeManagement />} />
      <Route path="/admin/attendance" element={<AttendanceManagement />} />
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
