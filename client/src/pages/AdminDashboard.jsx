import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiUsers, FiUserCheck, FiUserX, FiLogOut } from "react-icons/fi";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { formatDate, formatHours, formatLongDate, formatTime } from "../utils/format";

// title: "Admin Dashboard" (default) or "System Admin Dashboard".
// When the API returns adminStats (System Admin only) an extra admin section is shown.
const AdminDashboard = ({ title = "Admin Dashboard" }) => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // GET /api/dashboard/admin -> { date, stats, overview, recentActivity, employeeSummary }
  useEffect(() => {
    api
      .get("/dashboard/admin")
      .then((res) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (!data) return <div className="empty">Could not load dashboard.</div>;

  const { stats, overview, recentActivity, employeeSummary, adminStats, adminRecentActivity } = data;
  const maxPresent = Math.max(1, stats.totalEmployees, ...overview.map((d) => d.present));

  const cards = [
    { label: "Total Employees", value: stats.totalEmployees, icon: <FiUsers />, cls: "accent-navy" },
    { label: "Present Employees", value: stats.presentEmployees, icon: <FiUserCheck />, cls: "accent-blue" },
    { label: "Absent Employees", value: stats.absentEmployees, icon: <FiUserX />, cls: "accent-pink" },
    { label: "Not Checked Out", value: stats.notCheckedOut, icon: <FiLogOut />, cls: "accent-navy" },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">Daily attendance for {formatLongDate(data.date)}</p>
        </div>
        <div className="btn-row" style={{ marginTop: 0 }}>
          <Link to="/admin/attendance" className="btn btn-primary">{adminStats ? "Employee Attendance" : "View All Attendance"}</Link>
          {adminStats && <Link to="/system-admin/admin-attendance" className="btn btn-blue">Admin Attendance</Link>}
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((c) => (
          <div key={c.label} className={`stat-card ${c.cls}`}>
            <div className="stat-icon">{c.icon}</div>
            <small>{c.label}</small>
            <strong>{c.value}</strong>
          </div>
        ))}
      </div>

      {adminStats && (
        <>
          <h3 style={{ marginBottom: 12 }}>Admins Today</h3>
          <div className="stats-grid">
            {[
              { label: "Total Admins", value: adminStats.totalAdmins, icon: <FiUsers />, cls: "accent-navy" },
              { label: "Present Admins", value: adminStats.presentAdmins, icon: <FiUserCheck />, cls: "accent-blue" },
              { label: "Absent Admins", value: adminStats.absentAdmins, icon: <FiUserX />, cls: "accent-pink" },
              { label: "Admins Not Checked Out", value: adminStats.notCheckedOut, icon: <FiLogOut />, cls: "accent-navy" },
            ].map((c) => (
              <div key={c.label} className={`stat-card ${c.cls}`}>
                <div className="stat-icon">{c.icon}</div>
                <small>{c.label}</small>
                <strong>{c.value}</strong>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="grid-2">
        <div className="card">
          <h3>Attendance Overview (Last 7 Days)</h3>
          <div className="bar-chart">
            {overview.map((d) => (
              <div key={d.date} className="bar-col">
                <span className="bar-value">{d.present}</span>
                <div className="bar" style={{ height: `${(d.present / maxPresent) * 100}%` }} />
                <small>{formatDate(d.date).slice(0, 6)}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>Employee Summary (This Month)</h3>
          {employeeSummary.length === 0 ? (
            <div className="empty">No attendance yet this month.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Employee</th><th>Days</th><th>Hours</th></tr></thead>
                <tbody>
                  {employeeSummary.map((s) => (
                    <tr key={s._id}>
                      <td data-label="Employee">{s.name} <small className="muted">({s.employeeId})</small></td>
                      <td data-label="Days">{s.daysPresent}</td>
                      <td data-label="Hours">{formatHours(s.totalHours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Recent Attendance Activity</h3>
        {recentActivity.length === 0 ? (
          <div className="empty">No attendance activity yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Employee</th><th>ID</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Hours</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recentActivity.map((r) => (
                  <tr key={r._id}>
                    <td data-label="Employee">{r.employee?.name || "Unknown"}</td>
                    <td data-label="ID">{r.employee?.employeeId || "--"}</td>
                    <td data-label="Date">{formatDate(r.date)}</td>
                    <td data-label="Check-in">{formatTime(r.checkIn)}</td>
                    <td data-label="Check-out">{formatTime(r.checkOut)}</td>
                    <td data-label="Hours">{r.checkOut ? formatHours(r.totalWorkingHours) : "--"}</td>
                    <td data-label="Status"><StatusBadge status={r.checkOut ? "Present" : "Checked In"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {adminStats && (
        <div className="card">
          <h3>Recent Admin Attendance Activity</h3>
          {adminRecentActivity.length === 0 ? (
            <div className="empty">No admin attendance activity yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Admin</th><th>ID</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Hours</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {adminRecentActivity.map((r) => (
                    <tr key={r._id}>
                      <td data-label="Admin">{r.employee?.name || "Unknown"}</td>
                      <td data-label="ID">{r.employee?.employeeId || "--"}</td>
                      <td data-label="Date">{formatDate(r.date)}</td>
                      <td data-label="Check-in">{formatTime(r.checkIn)}</td>
                      <td data-label="Check-out">{formatTime(r.checkOut)}</td>
                      <td data-label="Hours">{r.checkOut ? formatHours(r.totalWorkingHours) : "--"}</td>
                      <td data-label="Status"><StatusBadge status={r.checkOut ? "Present" : "Checked In"} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default AdminDashboard;
