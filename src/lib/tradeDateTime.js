import { TZDate } from "@date-fns/tz";
// Form values are wall-clock strings in the explicitly selected timezone.
export function parseTradeDateTime(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(value)) return null;
  const normalized = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${normalized}Z`);
  if (!Number.isFinite(date.getTime())) return null;
  // Reject rolled-over dates such as February 30 or hour 24.
  return date.toISOString().slice(0,19) === normalized.slice(0,19) ? date : null;
}

export function toTradeDateTimeInput(iso, timezone = "UTC") {
  if (!iso) return "";
  const date = new TZDate(iso, timezone);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0,23) : "";
}

export function fromTradeDateTimeInput(value, timezone = "UTC") {
  const parsed = parseTradeDateTime(value);
  if (!parsed) return null;
  const date = new TZDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), parsed.getUTCHours(), parsed.getUTCMinutes(), parsed.getUTCSeconds(), parsed.getUTCMilliseconds(), timezone);
  // Reject nonexistent local times during a daylight-saving forward jump.
  if (toTradeDateTimeInput(date.toISOString(), timezone).slice(0,19) !== parsed.toISOString().slice(0,19)) return null;
  return new Date(date.getTime()).toISOString();
}

export function changeTradeDate(value, date) {
  return `${date.toISOString().slice(0,10)}T${value?.split("T")[1] || "00:00:00"}`;
}

export function changeTradeTime(value, kind, next) {
  const parts=(value?.split("T")[1] || "00:00:00").split(":");
  parts[kind === "hour" ? 0 : 1] = next;
  return `${value?.split("T")[0] || new Date().toISOString().slice(0,10)}T${parts.join(":")}`;
}

// The entry a new trade starts with: this minute, or just today when the journal keeps dates only.
export function newTradeEntry(timezone = "UTC", withTime = true, now = new Date().toISOString()) {
  const value = toTradeDateTimeInput(now, timezone);
  return withTime ? `${value.slice(0,16)}:00` : `${value.slice(0,10)}T00:00:00`;
}

// The first day picked for an exit: at the current time, so an exit today lands after its entry.
// `start` is the entry when both dates share one picker; its time is kept unless that would tie with it.
export function firstExitDay(date, start = "", timezone = "UTC", now = new Date().toISOString()) {
  const atNow = changeTradeDate(toTradeDateTimeInput(now, timezone), date);
  if (!start) return atNow;
  const atStart = changeTradeDate(start, date);
  return atStart === start && atNow > start ? atNow : atStart;
}

// Without clocks, both dates are midnight. An exit on the entry's day means "by the end of that day".
export function sameDayExit(values, withTime = true) {
  const { entry_datetime: entry, exit_datetime: exit } = values;
  if (withTime || !entry || !exit || entry.slice(0,10) !== exit.slice(0,10) || parseTradeDateTime(exit) > parseTradeDateTime(entry)) return values;
  return { ...values, exit_datetime: `${exit.slice(0,10)}T23:59:59` };
}

// Apply one complete clock edit without losing the stored date or sub-minute precision.
export function changeTradeClock(value, clock, timezone = "UTC", now = new Date().toISOString()) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clock)) return value || "";
  const date = value?.split("T")[0] || toTradeDateTimeInput(now, timezone).split("T")[0];
  const seconds = value?.split("T")[1]?.split(":")[2] || "00";
  return `${date}T${clock}:${seconds}`;
}
