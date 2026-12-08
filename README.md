# Employee Attendance Management System (GLOBALRISE HRMS)

A MERN stack application where employees can check in and check out, while administrators manage employees and monitor attendance records.

**Technology Stack:** React (Vite), React Router, Axios, Node.js, Express.js, MongoDB, Mongoose, JWT and bcryptjs.

## 1. Project Setup

### Requirements

- Node.js 18 or above
- MongoDB running locally or a MongoDB Atlas connection
- npm

### Backend Setup

Open a terminal and run:

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` and configure:

- `JWT_SECRET` – A secure random secret key.
- `MONGO_URI` – Your MongoDB connection string.
- `ADMIN_EMAIL` – Administrator email.
- `ADMIN_PASSWORD` – Administrator password.

Run the following commands:

```bash
npm run seed
npm run dev
```

The backend server runs at:

`http://localhost:5000`

### Frontend Setup

Open another terminal and run:

```bash
cd client
npm install
```

Create a `.env` file using `.env.example` and configure the required frontend environment variables.

Start the frontend:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

After logging in as an administrator, employees can be created through the Employee Management section.

### Running the API Test Suite

With MongoDB and the backend server running:

```bash
cd server
npm run test:api
```

This runs `seed/smokeTest.js` and verifies authentication, role-based access control, employee CRUD, soft delete, all attendance rules (including concurrent check-ins), date/search filters, and dashboard statistics (**35 passed, 0 failed**).

## 2. Application Pages

| Page | Route | Access |
|---|---|---|
| Login | `/login` | Everyone |
| Employee Dashboard | `/dashboard` | Employee |
| Attendance History | `/attendance-history` | Employee |
| Admin Dashboard | `/admin` | Admin |
| Employee Management | `/admin/employees` | Admin |
| Attendance Management | `/admin/attendance` | Admin |

## 3. API Endpoints

| Method | API Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | User login and JWT generation |
| GET | `/api/auth/me` | Logged in | Get current user |
| GET/POST | `/api/employees` | Admin | List and create employees |
| GET/PUT/DELETE | `/api/employees/:id` | Admin | View, update and soft delete employees |
| POST | `/api/attendance/check-in` | Logged in | Employee check-in |
| POST | `/api/attendance/check-out` | Logged in | Employee check-out |
| GET | `/api/attendance/my-records` | Logged in | View personal attendance history |
| GET | `/api/attendance` | Admin | View all attendance records |
| GET | `/api/attendance/:id` | Owner or Admin | View individual attendance record |
| GET | `/api/dashboard/admin` | Admin | Admin dashboard statistics |
| GET | `/api/dashboard/employee` | Logged in | Employee dashboard information |

## 4. Database Models

The application uses MongoDB with Mongoose for database management.

**Employee Model:**

- `employeeId` – Unique employee identification number.
- `name` – Employee name.
- `email` – Unique email address.
- `password` – Bcrypt-hashed password.
- `department` – Employee department.
- `designation` – Employee job designation.
- `role` – User role (`admin` or `employee`).
- `isActive` – Employee account status.
- `isDeleted` – Soft deletion status.
- `createdAt` – Record creation timestamp.
- `updatedAt` – Record update timestamp.

**Attendance Model:**

- `employee` – Reference to the Employee model.
- `date` – Attendance date in `YYYY-MM-DD` format.
- `checkIn` – Check-in timestamp.
- `checkOut` – Check-out timestamp.
- `totalWorkingHours` – Automatically calculated working hours.
- `status` – Attendance status (`Present`).
- `createdAt` – Record creation timestamp.
- `updatedAt` – Record update timestamp.

**Database Indexes:**

- Unique `employeeId` index.
- Unique `email` index.
- Unique compound `(employee, date)` index.
- Attendance `date` index.

## 5. Timezone Management

The application uses the `Asia/Kolkata` timezone (IST) for attendance date calculations.

- Check-in and check-out timestamps are stored as UTC instants.
- Attendance dates are calculated according to Indian Standard Time.
- The server handles automatic date and time generation.
- The frontend displays attendance times in IST.

Timezone handling is implemented in `server/utils/time.js`.

## 6. Attendance Rules

All attendance rules are enforced on the backend.

1. **One Check-in Per Day:** Each employee can create only one attendance record per day. A unique compound database index prevents duplicate records.
2. **No Check-out Without Check-in:** Employees cannot check out without an existing check-in record.
3. **No Double Check-out:** Employees cannot check out more than once on the same attendance record.
4. **Check-out Time Validation:** Check-out must be later than check-in.
5. **Automatic Date and Time:** The server generates attendance dates and timestamps automatically.
6. **Automatic Working Hours:** Total working hours are calculated from check-in and check-out timestamps and rounded to two decimal places.
7. **Security:** Employee identity is obtained from the authenticated JWT token. Admin routes require administrator authorization, and employees can only access their own attendance records.

No additional attendance rules, such as half-day or late marking, are applied.

## 7. Application Architecture

### Authentication

- React sends login credentials to the backend through the `/api/auth/login` endpoint.
- The backend verifies the user's password using bcrypt.
- A JWT token is generated after successful authentication.
- The token is stored in browser localStorage.

### API Communication

- Axios handles communication between the frontend and backend.
- An Axios interceptor automatically attaches the JWT token to authenticated requests.
- The backend authentication middleware verifies the token and identifies the logged-in user.

### Protected Routes

- React Router manages application navigation.
- The `ProtectedRoute` component restricts access based on authentication and user roles.
- Backend middleware independently enforces authentication and authorization.

### Employee Management

- Administrators can create, view, update and delete employee records.
- Employee deletion uses soft delete through the `isDeleted` field.
- Existing attendance records are preserved after employee deletion.

## 8. Project Folder Structure

```text
GLOBALRISE-HRM/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── utils/
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   ├── utils/
│   └── server.js
│
├── .gitignore
└── README.md
```

## 9. Screenshots

### Login Page
![Login Page](./screenshots/1-login.png)

### Admin Dashboard
![Admin Dashboard](./screenshots/2-admin-dashboard.png)

### Employee Management
![Employee Management](./screenshots/3-employee-management.png)

### Attendance Management
![Attendance Management](./screenshots/4-attendance-management.png)

### Employee Dashboard
![Employee Dashboard](./screenshots/5-employee-dashboard.png)

### Attendance History
![Attendance History](./screenshots/6-attendance-history.png)
