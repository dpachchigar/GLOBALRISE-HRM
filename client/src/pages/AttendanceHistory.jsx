import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import Spinner from "../components/Spinner";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { formatDate, formatHours, formatTime } from "../utils/format";

const AttendanceHistory = () => {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ from: "", to: "" });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // GET /api/attendance/my-records?from=&to=&page=  -> { records, total, page, pages }
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = { page, limit: 10 };
        if (filters.from) params.from = filters.from;
        if (filters.to) params.to = filters.to;
        const res = await api.get("/attendance/my-records", { params });
        setRecords(res.data.records);
        setMeta({ page: res.data.page, pages: res.data.pages, total: res.data.total });
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, filters]);

  const changeFilter = (e) => {
    setPage(1);
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <>
      <div className="page-head">
        <h1>Attendance History</h1>
      </div>

      <div className="card">
        <div className="filters">
          <label className="field inline"><span>From</span><input type="date" name="from" value={filters.from} onChange={changeFilter} /></label>
          <label className="field inline"><span>To</span><input type="date" name="to" value={filters.to} onChange={changeFilter} /></label>
          <button className="btn btn-outline" onClick={() => { setPage(1); setFilters({ from: "", to: "" }); }}>Clear</button>
        </div>

        {loading ? (
          <Spinner />
        ) : records.length === 0 ? (
          <div className="empty">No attendance records found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Check-in</th><th>Check-out</th><th>Working Hours</th><th>Status</th></tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id}>
                    <td data-label="Date">{formatDate(r.date)}</td>
                    <td data-label="Check-in">{formatTime(r.checkIn)}</td>
                    <td data-label="Check-out">{formatTime(r.checkOut)}</td>
                    <td data-label="Working Hours">{r.checkOut ? formatHours(r.totalWorkingHours) : "--"}</td>
                    <td data-label="Status"><StatusBadge status={r.checkOut ? "Present" : "Checked In"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={meta.page} pages={meta.pages} total={meta.total} onChange={setPage} />
      </div>
    </>
  );
};

export default AttendanceHistory;
