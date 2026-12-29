import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { useAdminAuth } from "../../hooks/useAdminAuth";
import "../../styles/admin.css";

export default function AdminLoginPage() {
  const { loading, authenticated, isAdmin, login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!loading && authenticated && isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-page">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
          <Lock size={22} color="#1c091d" />
          <h1>Admin Sign In</h1>
        </div>
        <p className="admin-login-subtitle">
          A. N. Mitra Memorial Lecture Series — Content Management System
        </p>

        {errorMsg && (
          <div className="reg-error-banner" role="alert">
            {errorMsg}
          </div>
        )}

        <div className="admin-field" style={{ marginBottom: "1rem" }}>
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            className="admin-input"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="admin-field" style={{ marginBottom: "1.35rem" }}>
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            className="admin-input"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="admin-btn admin-btn-primary"
          style={{ width: "100%", justifyContent: "center", padding: "0.7rem" }}
          disabled={submitting}
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>

        <div style={{ marginTop: "1rem", textAlign: "center" }}>
          <Link to="/" style={{ fontSize: "0.88rem", color: "#4d6f69" }}>
            ← Return to Public Website
          </Link>
        </div>
      </form>
    </div>
  );
}
