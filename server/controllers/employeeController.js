const Employee = require("../models/Employee");
const { ROLES, ASSIGNABLE_ROLES, guardCreate, guardUpdate, guardDelete, writableFields } = require("../utils/roles");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns an error message string, or null when the input is valid
const validate = (b, { isCreate, roles = ASSIGNABLE_ROLES }) => {
  if (isCreate || b.employeeId !== undefined) {
    if (!b.employeeId || !String(b.employeeId).trim()) return "Employee ID is required";
  }
  if (isCreate || b.name !== undefined) {
    if (!b.name || b.name.trim().length < 2) return "Name must be at least 2 characters";
  }
  if (isCreate || b.email !== undefined) {
    if (!b.email || !EMAIL_RE.test(b.email)) return "A valid email is required";
  }
  if (isCreate || b.department !== undefined) {
    if (!b.department || !b.department.trim()) return "Department is required";
  }
  if (isCreate || b.designation !== undefined) {
    if (!b.designation || !b.designation.trim()) return "Designation is required";
  }
  if (isCreate && (!b.password || b.password.length < 6)) return "Password must be at least 6 characters";
  if (!isCreate && b.password && b.password.length < 6) return "Password must be at least 6 characters";
  if (b.role !== undefined && !roles.includes(b.role)) return "Role must be admin or employee";
  return null;
};

// GET /api/employees?search=&page=&limit=
// ?role=employee -> employees only | ?role=admin -> admins (+ the protected System Admin)
const getEmployees = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const filter = { isDeleted: false };
    if (req.query.role !== undefined) {
      if (req.query.role === ROLES.EMPLOYEE) filter.role = ROLES.EMPLOYEE;
      else if (req.query.role === ROLES.ADMIN) filter.role = { $in: [ROLES.ADMIN, ROLES.SYSTEM_ADMIN] };
      else return res.status(400).json({ message: "role must be employee or admin" });
    }
    if (req.query.search) {
      const rx = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { employeeId: rx }, { email: rx }, { department: rx }];
    }
    const [employees, total] = await Promise.all([
      Employee.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Employee.countDocuments(filter),
    ]);
    res.json({ employees, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// GET /api/employees/:id
const getEmployee = async (req, res, next) => {
  try {
    const emp = await Employee.findOne({ _id: req.params.id, isDeleted: false });
    if (!emp) return res.status(404).json({ message: "Employee not found" });
    res.json({ employee: emp });
  } catch (err) {
    next(err);
  }
};

// POST /api/employees
const createEmployee = async (req, res, next) => {
  try {
    const denied = guardCreate(req.user, req.body);
    if (denied) return res.status(denied.status).json({ message: denied.message });
    const error = validate(req.body, { isCreate: true });
    if (error) return res.status(400).json({ message: error });
    const { employeeId, name, email, password, department, designation, role, isActive } = req.body;
    const normalizedId = String(employeeId).trim().toUpperCase();
    const activeWithId = await Employee.findOne({ employeeId: normalizedId, isDeleted: false });
    if (activeWithId) {
      return res.status(409).json({ message: "Employee ID already exists for an active account" });
    }
    const emp = await Employee.create({ employeeId, name, email, password, department, designation, role, isActive });
    const obj = emp.toObject();
    delete obj.password;
    res.status(201).json({ message: "Employee created", employee: obj });
  } catch (err) {
    next(err);
  }
};

// PUT /api/employees/:id  (password is optional; only re-hashed if provided)
// The System Admin account is protected: see guardUpdate in utils/roles.js
const updateEmployee = async (req, res, next) => {
  try {
    const emp = await Employee.findOne({ _id: req.params.id, isDeleted: false });
    if (!emp) return res.status(404).json({ message: "Employee not found" });

    const denied = guardUpdate(req.user, emp, req.body);
    if (denied) return res.status(denied.status).json({ message: denied.message });

    const roles = emp.role === ROLES.SYSTEM_ADMIN ? [ROLES.SYSTEM_ADMIN] : ASSIGNABLE_ROLES;
    const error = validate(req.body, { isCreate: false, roles });
    if (error) return res.status(400).json({ message: error });

    if (req.body.employeeId !== undefined && req.body.employeeId !== "") {
      const normalizedId = String(req.body.employeeId).trim().toUpperCase();
      const activeWithId = await Employee.findOne({
        employeeId: normalizedId,
        isDeleted: false,
        _id: { $ne: emp._id },
      });
      if (activeWithId) {
        return res.status(409).json({ message: "Employee ID already exists for an active account" });
      }
    }

    writableFields(emp).forEach((f) => {
      if (req.body[f] !== undefined && req.body[f] !== "") emp[f] = req.body[f];
    });
    await emp.save();
    const obj = emp.toObject();
    delete obj.password;
    res.json({ message: "Employee updated", employee: obj });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/employees/:id  -> SOFT delete so attendance history is kept
const deleteEmployee = async (req, res, next) => {
  try {
    const emp = await Employee.findOne({ _id: req.params.id, isDeleted: false });
    if (!emp) return res.status(404).json({ message: "Employee not found" });
    const denied = guardDelete(req.user, emp);
    if (denied) return res.status(denied.status).json({ message: denied.message });
    emp.isDeleted = true;
    emp.isActive = false;
    await emp.save();
    res.json({ message: "Employee deleted (attendance history preserved)" });
  } catch (err) {
    next(err);
  }
};

module.exports = { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee };
