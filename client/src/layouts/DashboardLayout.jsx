import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  FiGrid,
  FiClock,
  FiUsers,
  FiCalendar,
  FiLogOut,
  FiMenu,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const links =
    user.role === "admin"
      ? [
          { to: "/admin", label: "Dashboard", icon: <FiGrid />, end: true },
          { to: "/admin/employees", label: "Employees", icon: <FiUsers /> },
          {
            to: "/admin/attendance",
            label: "Attendance",
            icon: <FiCalendar />,
          },
        ]
      : [
          { to: "/dashboard", label: "Dashboard", icon: <FiGrid /> },
          {
            to: "/attendance-history",
            label: "Attendance History",
            icon: <FiClock />,
          },
        ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <img
            src="/globalrise-logo.png"
            alt="GLOBALRISE HRM logo"
            className="brand-logo"
          />
          <div>
            <strong>GLOBALRISE</strong>
            <small>HRM</small>
          </div>
        </div>

        <nav>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setOpen(false)}
            >
              {l.icon} {l.label}
            </NavLink>
          ))}
        </nav>

        <button className="nav-link logout" onClick={handleLogout}>
          <FiLogOut /> Logout
        </button>
      </aside>

      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <FiX /> : <FiMenu />}
          </button>

          <div className="topbar-user">
            <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
            <div className="topbar-text">
              <strong>{user.name}</strong>
              <small>
                {user.role === "admin" ? "Administrator" : user.designation}
              </small>
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
