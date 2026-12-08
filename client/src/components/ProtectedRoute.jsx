import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { homeFor } from "../utils/roles";
import Spinner from "./Spinner";

// Wrap a page with <ProtectedRoute roles={["admin", "system_admin"]}> to require login
// and one of the listed roles. (UI convenience only - the backend enforces the real rules.)
const ProtectedRoute = ({ roles, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner full />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    // Logged in but wrong role: send to their own home page
    return <Navigate to={homeFor(user.role)} replace />;
  }
  return children;
};

export default ProtectedRoute;
