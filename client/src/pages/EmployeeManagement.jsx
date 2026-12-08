import { useEffect, useState } from "react";
import { FiEdit2, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";

const EMPTY_FORM = { employeeId: "", name: "", email: "", password: "", department: "", designation: "", role: "employee", isActive: true };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Defined OUTSIDE the page component so inputs keep focus while typing.
const Field = ({ label, name, type = "text", placeholder, form, errors, onChange, disabled }) => (
  <label className="field">
    <span>{label}</span>
    <input type={type} name={name} value={form[name]} onChange={onChange} placeholder={placeholder} disabled={disabled} className={errors[name] ? "invalid" : ""} />
    {errors[name] && <em className="field-error">{errors[name]}</em>}
  </label>
);

// kind="employee" (default): Employee Management | kind="admin": Admin Management.
// Both use the same API (/api/employees?role=...). The server decides who may do what;
// the System Admin row is shown locked because the server refuses changes to it.
const EmployeeManagement = ({ kind = "employee" }) => {
  const isAdminPage = kind === "admin";
  const toast = useToast();
  const { user: me } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0); // bump this number to re-fetch the list

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = adding a new employee
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // GET /api/employees?search=&page= -> { employees, total, page, pages }
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get("/employees", { params: { page, limit: 10, search, role: kind } });
        setEmployees(res.data.employees);
        setMeta({ page: res.data.page, pages: res.data.pages, total: res.data.total });
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, search, reload, kind]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, role: kind });
    setErrors({});
    setShowForm(true);
  };

  const isSystemAdminForm = form.role === "system_admin"; // editing the protected account (own profile only)
  const lockOwn = !!editingId && editingId === me._id; // nobody can change their own role / status

  const openEdit = (emp) => {
    setEditingId(emp._id);
    setForm({ ...emp, password: "" }); // password left blank = keep the old one
    setErrors({});
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  // Quick checks for friendly messages. The backend validates again.
  const validate = () => {
    const e = {};
    if (!form.employeeId.trim()) e.employeeId = "Employee ID is required";
    if (form.name.trim().length < 2) e.name = "Name must be at least 2 characters";
    if (!EMAIL_RE.test(form.email)) e.email = "Enter a valid email";
    if (!form.department.trim()) e.department = "Department is required";
    if (!form.designation.trim()) e.designation = "Designation is required";
    if (!editingId && form.password.length < 6) e.password = "Password must be at least 6 characters";
    if (editingId && form.password && form.password.length < 6) e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        employeeId: form.employeeId, name: form.name, email: form.email, password: form.password,
        department: form.department, designation: form.designation, role: form.role, isActive: form.isActive,
      };
      const res = editingId ? await api.put(`/employees/${editingId}`, payload) : await api.post("/employees", payload);
      toast.success(res.data.message);
      setShowForm(false);
      setReload((n) => n + 1);
    } catch (err) {
      // e.g. "Duplicate value for email" from the backend
      setErrors({ form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  // DELETE /api/employees/:id  (soft delete on the backend)
  const confirmDelete = async () => {
    try {
      const res = await api.delete(`/employees/${toDelete._id}`);
      toast.success(res.data.message);
      setToDelete(null);
      if (employees.length === 1 && page > 1) setPage(page - 1);
      else setReload((n) => n + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setToDelete(null);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>{isAdminPage ? "Admin Management" : "Employee Management"}</h1>
        <button className="btn btn-primary" onClick={openAdd}><FiPlus /> {isAdminPage ? "Add Admin" : "Add Employee"}</button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="search-box">
            <FiSearch />
            <input placeholder="Search by name, ID, email or department" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : employees.length === 0 ? (
          <div className="empty">No employees found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>{isAdminPage ? "Admin ID" : "Employee ID"}</th><th>Name</th><th>Email</th><th>Department</th><th>Designation</th><th>Role</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id}>
                    <td data-label={isAdminPage ? "Admin ID" : "Employee ID"}>{emp.employeeId}</td>
                    <td data-label="Name">{emp.name}</td>
                    <td data-label="Email">{emp.email}</td>
                    <td data-label="Department">{emp.department}</td>
                    <td data-label="Designation">{emp.designation}</td>
                    <td data-label="Role"><StatusBadge status={emp.role} /></td>
                    <td data-label="Status"><StatusBadge status={emp.isActive ? "Active" : "Inactive"} /></td>
                    <td data-label="Actions">
                      {emp.role === "system_admin" && emp._id !== me._id ? (
                        <small className="muted">Protected</small>
                      ) : (
                        <>
                          <button className="icon-btn" title="Edit" onClick={() => openEdit(emp)}><FiEdit2 /></button>
                          <button className="icon-btn danger" title={emp.role === "system_admin" ? "Protected account" : "Delete"} disabled={emp._id === me._id || emp.role === "system_admin"} onClick={() => setToDelete(emp)}><FiTrash2 /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={meta.page} pages={meta.pages} total={meta.total} onChange={setPage} />
      </div>

      {showForm && (
        <div className="modal-backdrop" onClick={() => !saving && setShowForm(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} noValidate>
            <h2>{editingId ? (isSystemAdminForm ? "Edit My Profile" : isAdminPage ? "Edit Admin" : "Edit Employee") : isAdminPage ? "Add Admin" : "Add Employee"}</h2>
            {errors.form && <div className="alert alert-error">{errors.form}</div>}
            <div className="form-grid">
              <Field form={form} errors={errors} onChange={handleChange} label={isAdminPage ? "Admin ID" : "Employee ID"} name="employeeId" placeholder={isAdminPage ? "ADM001" : "EMP001"} disabled={isSystemAdminForm} />
              <Field form={form} errors={errors} onChange={handleChange} label="Full Name" name="name" placeholder="Jane Doe" />
              <Field form={form} errors={errors} onChange={handleChange} label="Email" name="email" type="email" placeholder="jane@company.com" disabled={isSystemAdminForm} />
              <Field form={form} errors={errors} onChange={handleChange} label={editingId ? "New Password (optional)" : "Password"} name="password" type="password" placeholder="Min 6 characters" />
              <Field form={form} errors={errors} onChange={handleChange} label="Department" name="department" placeholder="Engineering" />
              <Field form={form} errors={errors} onChange={handleChange} label="Designation" name="designation" placeholder="Developer" />
              <label className="field">
                <span>Role</span>
                <select name="role" value={form.role} onChange={handleChange} disabled={isSystemAdminForm || lockOwn}>
                  {isSystemAdminForm && <option value="system_admin">System Admin</option>}
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label className="field checkbox">
                <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} disabled={isSystemAdminForm || lockOwn} />
                <span>Active account</span>
              </label>
            </div>
            <div className="btn-row end">
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </form>
        </div>
      )}

      {toDelete && (
        <div className="modal-backdrop" onClick={() => setToDelete(null)}>
          <div className="modal small" onClick={(e) => e.stopPropagation()}>
            <h2>Delete employee?</h2>
            <p>
              <strong>{toDelete.name}</strong> ({toDelete.employeeId}) will no longer be able to log in. Their past attendance
              records are kept.
            </p>
            <div className="btn-row end">
              <button className="btn btn-outline" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default EmployeeManagement;
