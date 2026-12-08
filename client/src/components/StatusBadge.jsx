// Colored pill. For an attendance record: no checkOut yet -> "Checked In".
const LABELS = { system_admin: "System Admin" };

const StatusBadge = ({ status }) => {
  const map = {
    Present: "badge-green",
    "Checked In": "badge-blue",
    "Checked Out": "badge-green",
    "Not Checked In": "badge-gray",
    Active: "badge-green",
    Inactive: "badge-gray",
    system_admin: "badge-pink",
    admin: "badge-pink",
    employee: "badge-blue",
  };
  return <span className={`badge ${map[status] || "badge-gray"}`}>{LABELS[status] || status}</span>;
};

export default StatusBadge;
