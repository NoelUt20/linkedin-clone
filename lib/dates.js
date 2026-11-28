// Dates are stored as "YYYY-MM", which is what <input type="month"> produces.
// Profiles saved before the month pickers hold free text ("Jan 2022",
// "juni 2025", "2019"), so every reader here accepts both.
const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, maj: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11,
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ISO_MONTH = /^(\d{4})-(\d{2})$/;

// Months since year 0 (year * 12 + month index), or null without a 4-digit year.
export function parseMonth(text) {
  if (!text) return null;
  const iso = text.match(ISO_MONTH);
  if (iso) return Number(iso[1]) * 12 + Number(iso[2]) - 1;
  const year = text.match(/\b(\d{4})\b/);
  if (!year) return null;
  const word = text.toLowerCase().match(/[a-zåäö]{3,}/);
  const month = word ? MONTHS[word[0].slice(0, 3)] : undefined;
  return Number(year[1]) * 12 + (month ?? 0);
}

export function nowMonth() {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
}

// "2024-01" -> "Jan 2024". Legacy free text is shown as the user wrote it.
export function formatMonthValue(text) {
  if (!text) return "";
  const months = text.match(ISO_MONTH) ? parseMonth(text) : null;
  if (months === null) return text;
  return `${MONTH_NAMES[months % 12]} ${Math.floor(months / 12)}`;
}

// Converts whatever was saved into a value a month input accepts ("" if it
// can't be read), so old entries open pre-filled in the picker.
export function toMonthInput(text) {
  const months = parseMonth(text);
  if (months === null) return "";
  return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, "0")}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDay(text) {
  const match = text?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

// Today as the "YYYY-MM-DD" an <input type="date"> uses, in the local time zone.
export function todayInput() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// How long ago a post was made, the way LinkedIn shows it: 3d, 2w, 5mo, 1yr.
// A date in the future is shown as the date itself.
export function formatPostAge(text) {
  const posted = parseDay(text);
  if (!posted) return "";
  const today = new Date();
  const days = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - posted) / DAY_MS);
  if (days < 0) return `${MONTH_NAMES[posted.getMonth()]} ${posted.getDate()}, ${posted.getFullYear()}`;
  if (days === 0) return "Today";
  if (days < 7) return `${days}d`;
  if (days < 30) return `${Math.floor(days / 7)}w`;
  if (days < 365) return `${Math.floor(days / 30)}mo`;
  return `${Math.floor(days / 365)}yr`;
}
