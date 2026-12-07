# Employee Attendance Management System (GlobalRise HRMS)

A MERN stack app where employees check in/out and admins manage employees and view attendance.

**Stack:** React (Vite) + React Router + Axios · Node.js + Express · MongoDB + Mongoose · JWT + bcryptjs

## 1. Run the project

Requirements: Node.js 18+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
# Backend (terminal 1)
cd server
npm install
cp .env.example .env        # then edit .env: set JWT_SECRET (any long random text) and MONGO_URI
npm run seed                # creates the default admin from ADMIN_EMAIL / ADMIN_PASSWORD in .env
npm run dev                 # http://localhost:5000

# Frontend (terminal 2)
cd client
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

Default admin (from `.env.example`): `admin@globalrise.com` / `Admin@12345`. Change it in `.env` before seeding.
Create employees from **Employee Management** after logging in as admin, then log in as that employee.

### Run the automated API check (server must be running)
```bash
cd server
npm run test:api
```
It checks login, role protection, employee CRUD, every attendance rule (including 5 simultaneous check-ins), search/date filters, dashboards and soft delete.

## 2. Pages

| Page | Route | Who |
|---|---|---|
| Login | `/login` | everyone |
| Employee Dashboard | `/dashboard` | employee |
| Attendance History | `/attendance-history` | employee |
| Admin Dashboard | `/admin` | admin |
| Employee Management | `/admin/employees` | admin |
| Attendance Management | `/admin/attendance` | admin |

## 3. API

| Method & path | Access | Purpose |
|---|---|---|
| POST `/api/auth/login` | public | email + password, returns JWT |
| GET `/api/auth/me` | logged in | current user |
| GET/POST `/api/employees` | admin | list (search, pagination) / create |
| GET/PUT/DELETE `/api/employees/:id` | admin | read / update / soft delete |
| POST `/api/attendance/check-in` | logged in | check in (today) |
| POST `/api/attendance/check-out` | logged in | check out (today) |
| GET `/api/attendance/my-records` | logged in | own history (`from`, `to`, `page`) |
| GET `/api/attendance` | admin | all records (`date`, `search`, `page`) |
| GET `/api/attendance/:id` | owner or admin | one record |
| GET `/api/dashboard/admin` | admin | live statistics |
| GET `/api/dashboard/employee` | logged in | own dashboard data |

## 4. Database models

**Employee:** `employeeId` (unique), `name`, `email` (unique), `password` (bcrypt hash, never returned), `department`, `designation`, `role` (`admin`/`employee`), `isActive`, `isDeleted` (soft delete), `createdAt`, `updatedAt`.

**Attendance:** `employee` (ref Employee), `date` (`YYYY-MM-DD`), `checkIn`, `checkOut`, `totalWorkingHours`, `status` (`Present`), `createdAt`, `updatedAt`.
Indexes: **unique `(employee, date)`** and `date`.

## 5. Timezone

Check-in/out times are stored as UTC instants. The attendance **date** is computed in **Asia/Kolkata (IST)** (`server/utils/time.js`), so "today" is the same for everyone regardless of server timezone. The UI displays times in IST.

## 6. How the attendance rules are enforced (backend only)

1. **One check-in per day:** the unique `(employee, date)` index. A second insert fails with error 11000 and the API returns 409. Because the database enforces it, simultaneous requests cannot create duplicates.
2. **No check-out without check-in:** check-out looks up today's record; none found returns 400.
3. **No double check-out:** if `checkOut` is already set, return 409. The update itself is `findOneAndUpdate({ _id, checkOut: null })`, so two simultaneous check-outs cannot both win.
4. **Check-out later than check-in:** compared on the server clock; otherwise 400.
5. **Automatic date/time:** the server uses its own clock; the client sends no time.
6. **Automatic hours:** `(checkOut - checkIn)` in hours, rounded to 2 decimals.
7. **Security:** the employee is taken from the JWT, never from the request body; admin routes use `protect` + `adminOnly`; `/attendance/:id` checks ownership.

No other attendance rules (such as half-day or late marking) are applied.

## 7. How the pieces connect (for your mentor)

- **Login:** React posts email/password to `/auth/login`. The server finds the user, compares with bcrypt, and returns a JWT. The token is saved in `localStorage`.
- **Every request:** the Axios interceptor in `client/src/services/api.js` adds `Authorization: Bearer <token>`. The `protect` middleware verifies it and loads the user.
- **Protected routes:** `ProtectedRoute` in React redirects by login state and role; the backend independently enforces roles, so the UI is not the only guard.
- **Soft delete:** deleting an employee sets `isDeleted: true`, so they cannot log in but old attendance still shows their name.

## 8. Folder structure

```
client/src/  components/ context/ layouts/ pages/ services/ utils/ App.jsx main.jsx index.css
server/      config/ controllers/ middleware/ models/ routes/ seed/ utils/ server.js
```

## 9. Requirement checklist

Status key: **Implemented** = code written; **Verified** = actually run. Nothing is Verified yet, because the build environment had no MongoDB and blocked package installs. Run `npm run test:api` to verify the backend rows.

| Requirement | Implementation | Status | Test result |
|---|---|---|---|
| Login (admin + employee), JWT, bcrypt | `authController.js`, `Login.jsx` | Implemented | Not run |
| Seeded default admin | `seed/seedAdmin.js` | Implemented | Not run |
| Protected routes + role-based access | `middleware/auth.js`, `ProtectedRoute.jsx` | Implemented | Not run |
| Employee CRUD, unique ID/email, search, delete confirmation | `employeeController.js`, `EmployeeManagement.jsx` | Implemented | Not run |
| Soft delete keeps attendance | `deleteEmployee` | Implemented | Not run |
| Check-in / check-out | `attendanceController.js`, `EmployeeDashboard.jsx` | Implemented | Not run |
| Rules 1-4 and concurrency | unique index, atomic update | Implemented | Not run |
| Working hours auto-calculated | `checkOut` | Implemented | Not run |
| Employee dashboard fields | `/dashboard/employee`, `EmployeeDashboard.jsx` | Implemented | Not run |
| Attendance history | `/attendance/my-records`, `AttendanceHistory.jsx` | Implemented | Not run |
| Admin dashboard (4 stats, overview, recent activity, summary) | `dashboardController.js`, `AdminDashboard.jsx` | Implemented | Not run |
| Attendance management: date filter, name/ID search, pagination | `getAllAttendance`, `AttendanceManagement.jsx` | Implemented | Not run |
| GlobalRise colors and fonts, responsive layout | `index.css`, `index.html` | Implemented | Not run (no visual check) |
| Screenshots | none | Not Implemented | Take them after running the app |
