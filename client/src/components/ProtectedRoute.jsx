import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Spinner from "./Spinner";

// Wrap a page with <ProtectedRoute role="admin"> to require login (and optionally a role).
const ProtectedRoute = ({ role, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner full />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    // Logged in but wrong role: send to their own home page
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }
  return children;
};

export default ProtectedRoute;
