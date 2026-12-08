import { useState } from "react";
import EmployeeDashboard from "./EmployeeDashboard";
import AttendanceHistory from "./AttendanceHistory";

// "My Attendance" for Admin and System Admin: check in / check out + own history.
// Reuses the employee pages; they only ever call the "own attendance" APIs.
const MyAttendance = () => {
  const [version, setVersion] = useState(0); // bump to reload the history after check-in/out
  return (
    <>
      <EmployeeDashboard onChange={() => setVersion((v) => v + 1)} />
      <AttendanceHistory key={version} />
    </>
  );
};

export default MyAttendance;
