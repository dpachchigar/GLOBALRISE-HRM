// Colored pill. For an attendance record: no checkOut yet -> "Checked In".
const StatusBadge = ({ status }) => {
  const map = {
    Present: "badge-green",
    "Checked In": "badge-blue",
    "Checked Out": "badge-green",
    "Not Checked In": "badge-gray",
    Active: "badge-green",
    Inactive: "badge-gray",
    admin: "badge-pink",
    employee: "badge-blue",
  };
  return <span className={`badge ${map[status] || "badge-gray"}`}>{status}</span>;
};

export default StatusBadge;
