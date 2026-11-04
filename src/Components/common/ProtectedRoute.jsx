import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600 dark:text-gray-300">
          Loading...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === "patient") {
      return <Navigate to="/patient-dashboard" replace />;
    }

    if (user.role === "doctor") {
      return <Navigate to="/doctor-dashboard" replace />;
    }

    if (user.role === "admin") {
  return <Navigate to="/admin-dashboard" replace />;
}

    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;