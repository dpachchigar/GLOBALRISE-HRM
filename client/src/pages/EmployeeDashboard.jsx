import { useCallback, useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { formatHours, formatLongDate, formatTime } from "../utils/format";

// onChange (optional): called after a check-in/out, so a parent page can refresh its history
const EmployeeDashboard = ({ onChange }) => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // GET /api/dashboard/employee -> { date, employee, today, month }
  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get("/dashboard/employee");
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Both buttons call the backend; the backend enforces all the rules.
  // We just show its message and reload the numbers.
  const handleAction = async (path) => {
    setBusy(true);
    try {
      const res = await api.post(`/attendance/${path}`);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      await loadDashboard();
      if (onChange) onChange();
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (!data) return <div className="empty">Could not load dashboard.</div>;

  const { employee, today, month } = data;
  const checkedIn = today.status !== "Not Checked In";
  const checkedOut = today.status === "Checked Out";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hello, {employee.name}</h1>
          <p className="muted">{formatLongDate(data.date)}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Today's Attendance</h3>
          <div className="status-row">
            <StatusBadge status={today.status} />
          </div>
          <div className="info-grid">
            <div><small>Check-in</small><strong>{formatTime(today.checkIn)}</strong></div>
            <div><small>Check-out</small><strong>{formatTime(today.checkOut)}</strong></div>
            <div><small>Total Working Hours</small><strong>{checkedOut ? formatHours(today.totalWorkingHours) : "--"}</strong></div>
          </div>
          <div className="btn-row">
            <button className="btn btn-primary" disabled={busy || checkedIn} onClick={() => handleAction("check-in")}>
              Check In
            </button>
            <button className="btn btn-blue" disabled={busy || !checkedIn || checkedOut} onClick={() => handleAction("check-out")}>
              Check Out
            </button>
          </div>
        </div>

        <div className="card">
          <h3>My Profile</h3>
          <div className="info-grid">
            <div><small>Employee ID</small><strong>{employee.employeeId}</strong></div>
            <div><small>Name</small><strong>{employee.name}</strong></div>
            <div><small>Department</small><strong>{employee.department}</strong></div>
            <div><small>Designation</small><strong>{employee.designation}</strong></div>
          </div>
        </div>
      </div>

      <div className="stats-grid two">
        <div className="stat-card accent-blue"><small>Days Present This Month</small><strong>{month.daysPresent}</strong></div>
        <div className="stat-card accent-pink"><small>Hours Worked This Month</small><strong>{formatHours(month.totalHours)}</strong></div>
      </div>
    </>
  );
};

export default EmployeeDashboard;
