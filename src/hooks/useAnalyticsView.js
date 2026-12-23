import { useSyncExternalStore } from "react";
import { format, subMonths } from "date-fns";

// One date range, display unit and break-even choice for the whole Analytics page, so
// Performance and Breakdown always describe the same trades the same way.
let state = {
  range: "YTD",
  // A journal that can't show this unit falls back to R.
  unit: "R",
  customRange: {
    start: format(subMonths(new Date(), 3), "yyyy-MM-dd"),
    end: format(new Date(), "yyyy-MM-dd"),
  },
  includeBreakEven: false,
};
const listeners = new Set();

function update(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => state;

export const setAnalyticsRange = (range) => update({ range });
export const setAnalyticsCustomRange = (customRange) => update({ customRange });
export const setAnalyticsUnit = (unit) => update({ unit });
export const setIncludeBreakEven = (includeBreakEven) => update({ includeBreakEven });

export function useAnalyticsView() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
