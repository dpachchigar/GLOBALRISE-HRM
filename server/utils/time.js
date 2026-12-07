// TIMEZONE STRATEGY
// - Timestamps (checkIn / checkOut) are stored as real UTC instants (MongoDB Date).
// - The attendance "date" is a string YYYY-MM-DD computed in ONE fixed timezone
//   (Asia/Kolkata, IST) so "today" is the same for everybody and never shifts
//   with the server's own timezone.
const TIMEZONE = "Asia/Kolkata";

// en-CA formats dates as YYYY-MM-DD
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const toDateString = (d = new Date()) => dateFormatter.format(d);

const isValidDateString = (s) =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));

// Hours between two Date objects, rounded to 2 decimals
const hoursBetween = (start, end) =>
  Math.round(((end - start) / 36e5) * 100) / 100;

module.exports = { TIMEZONE, toDateString, isValidDateString, hoursBetween };
