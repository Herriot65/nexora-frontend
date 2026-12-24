import { useSyncExternalStore } from "react";

// How dates and times read in the app, kept in this browser like the theme.
const KEY = "nexora.dateDisplay";
const DEFAULTS = { date: "full", time: "24" };
export const DATE_FORMATS = [
  { value: "full", label: "Full date" },
  { value: "dmy", label: "Day/Month/Year" },
  { value: "mdy", label: "Month/Day/Year" },
  { value: "ymd", label: "Year/Month/Day" },
];
export const TIME_FORMATS = [{ value: "24", label: "24 hour" }, { value: "12", label: "12 hour" }];

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(globalThis.localStorage?.getItem(KEY) || "{}") }; } catch { return { ...DEFAULTS }; }
}
let state = read();
const listeners = new Set();
export function getDateDisplay() { return state; }
export function setDateDisplay(patch) {
  state = { ...state, ...patch };
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep it for this visit */ }
  listeners.forEach(listener => listener());
}
export function useDateDisplay() {
  return useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener); }, getDateDisplay, getDateDisplay);
}

const pad = number => String(number).padStart(2, "0");
// A calendar day (a Date at UTC midnight) in the chosen format. `fullOptions` shapes the full date.
export function formatDay(date, format = state.date, fullOptions = { month: "short", day: "numeric", year: "numeric" }, locale) {
  if (!date) return "";
  const [d, m, y] = [pad(date.getUTCDate()), pad(date.getUTCMonth() + 1), date.getUTCFullYear()];
  if (format === "dmy") return `${d}/${m}/${y}`;
  if (format === "mdy") return `${m}/${d}/${y}`;
  if (format === "ymd") return `${y}/${m}/${d}`;
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...fullOptions }).format(date);
}
// "HH:MM" in the chosen clock.
export function formatClock(clock, format = state.time) {
  if (!clock || format !== "12") return clock;
  const [hour, minute] = clock.split(":").map(Number);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? "AM" : "PM"}`;
}

// Accepts "9", "930", "0930", "9:30", "09:30", "9:30 pm" or "12am" and returns "HH:MM", or null.
export function parseClock(text) {
  const meridiem = /([ap])\.?\s*m?\.?\s*$/i.exec(String(text).trim())?.[1]?.toLowerCase();
  const digits = String(text).replace(/\D/g, "");
  if (!digits || digits.length > 4) return null;
  let [hour, minute] = digits.length <= 2 ? [Number(digits), 0] : [Number(digits.slice(0, -2)), Number(digits.slice(-2))];
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = hour % 12 + (meridiem === "p" ? 12 : 0);
  }
  return hour <= 23 && minute <= 59 ? `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}` : null;
}
