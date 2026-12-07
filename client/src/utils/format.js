// All times are shown in IST (same timezone the backend uses for "today").
const TZ = "Asia/Kolkata";

export const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: true })
    : "--";

// date is the backend string "YYYY-MM-DD"
export const formatDate = (dateStr) =>
  dateStr
    ? new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "--";

export const formatLongDate = (dateStr) =>
  new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// 2.5 -> "2h 30m"
export const formatHours = (h) => {
  if (!h) return "0h 0m";
  const total = Math.round(h * 60);
  return `${Math.floor(total / 60)}h ${total % 60}m`;
};
