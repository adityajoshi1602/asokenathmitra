import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAdminAuth } from "../hooks/useAdminAuth";

export default function AdminRouteGuard() {
  const { loading, authenticated, isAdmin } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card" style={{ textAlign: "center" }}>
          <p style={{ margin: 0 }}>Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
