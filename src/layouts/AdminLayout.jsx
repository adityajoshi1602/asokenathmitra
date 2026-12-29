import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  ExternalLink,
  Image,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Users,
  Mic,
  X,
} from "lucide-react";
import { useAdminAuth } from "../hooks/useAdminAuth";
import "../styles/admin.css";

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/editions", label: "Editions", icon: Layers },
  { to: "/admin/speakers", label: "Speakers", icon: Mic },
  { to: "/admin/sessions", label: "Sessions & Schedule", icon: Calendar },
  { to: "/admin/lectures", label: "Lectures", icon: BookOpen },
  { to: "/admin/participants", label: "Participants", icon: Users },
  { to: "/admin/media", label: "Media Library", icon: Image },
];

export default function AdminLayout({ title, children }) {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-brand">
          <h2>ANM Memorial CMS</h2>
          <span>{admin?.email || "Administrator"} ({admin?.role || "admin"})</span>
        </div>

        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="admin-nav-divider" />

          <Link to="/" className="admin-nav-link" onClick={() => setSidebarOpen(false)}>
            <ExternalLink size={18} />
            <span>View Website</span>
          </Link>

          <button type="button" className="admin-nav-link" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      <div className="admin-content-area">
        <header className="admin-topbar">
          <h1 className="admin-topbar-title">{title}</h1>
          <button
            type="button"
            className="admin-mobile-toggle"
            onClick={() => setSidebarOpen((p) => !p)}
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            <span>Menu</span>
          </button>
        </header>

        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
