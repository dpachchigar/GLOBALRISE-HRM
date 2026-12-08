import { useEffect, useState } from "react";
import { FiSearch } from "react-icons/fi";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import Spinner from "../components/Spinner";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { formatDate, formatHours, formatTime } from "../utils/format";

// type="employee" (default): Employee Attendance | type="admin": Admin Attendance (System Admin only;
// the server enforces this - the page is just the view)
const AttendanceManagement = ({ type = "employee" }) => {
  const isAdminView = type === "admin";
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState(""); // applied search (after debounce)
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Wait 400ms after typing stops before searching (avoids a request per key press)
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // GET /api/attendance?type=&date=&search=&page= -> { records, total, page, pages }
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = { page, limit: 10, type };
        if (search) params.search = search;
        if (date) params.date = date;
        const res = await api.get("/attendance", { params });
        setRecords(res.data.records);
        setMeta({ page: res.data.page, pages: res.data.pages, total: res.data.total });
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, search, date, type]);

  return (
    <>
      <div className="page-head">
        <h1>{isAdminView ? "Admin Attendance" : "Employee Attendance"}</h1>
      </div>

      <div className="card">
        <div className="filters">
          <div className="search-box">
            <FiSearch />
            <input placeholder={isAdminView ? "Search by admin name or ID" : "Search by employee name or ID"} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          </div>
          <label className="field inline">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
          </label>
          <button className="btn btn-outline" onClick={() => { setSearchInput(""); setSearch(""); setDate(""); setPage(1); }}>
            Clear
          </button>
        </div>

        {loading ? (
          <Spinner />
        ) : records.length === 0 ? (
          <div className="empty">No attendance records match your filters.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>{isAdminView ? "Admin ID" : "Employee ID"}</th><th>Name</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Working Hours</th><th>Status</th></tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id}>
                    <td data-label={isAdminView ? "Admin ID" : "Employee ID"}>{r.employee?.employeeId || "--"}</td>
                    <td data-label="Name">{r.employee?.name || "Unknown"}</td>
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

export default AttendanceManagement;
