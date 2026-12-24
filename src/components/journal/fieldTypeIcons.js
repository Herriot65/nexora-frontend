import { Activity, AlignLeft, ArrowLeftRight, Calendar, CalendarCheck, CalendarClock, CandlestickChart, CircleChevronDown, CircleDot, Clock, Crosshair, Globe, Hash, Image, Images, Link, ListChecks, LogOut, Receipt, Repeat, Shield, Sigma, Smile, SquareCheck, Star, TrendingUp, TriangleAlert, Type } from "lucide-react";

// One icon per custom field type, for the type lists and wherever a field's type is shown.
export const FIELD_TYPE_ICONS = {
  text: Type, number: Hash, select: CircleChevronDown, multiselect: ListChecks, date: Calendar,
  rating: Star, boolean: SquareCheck, longtext: AlignLeft, files: Image, url: Link, formula: Sigma,
};
export const withTypeIcons = types => types.map(type => ({ ...type, icon: FIELD_TYPE_ICONS[type.value] }));

// Icons for the built-in trade fields, shown beside their names like a custom field's type icon.
export const BUILT_IN_FIELD_ICONS = {
  asset: CandlestickChart, side: ArrowLeftRight, entry_datetime: CalendarClock, exit_datetime: CalendarCheck,
  risk_percent: Shield, pnl_r: TrendingUp, status: CircleDot, "trade-exit-reason": LogOut,
  commission: Receipt, swap: Repeat, reference_timeframe: Clock, opportunity_timeframe: Clock, entry_timeframe: Clock,
  trade_score: Star, trend_direction: Activity, session: Globe, setup: Crosshair, emotions: Smile, mistakes: TriangleAlert,
  notes: AlignLeft, screenshots: Images,
};
export function fieldIcon(id, definition) {
  if (definition?.role === "exit_reason") return LogOut;
  if (definition) return FIELD_TYPE_ICONS[definition.field_type] ?? Type;
  return BUILT_IN_FIELD_ICONS[id] ?? null;
}

// Built-in fields whose type can change, with the type their values have today. Changing one copies
// its values into a new custom field and hides it; core fields that charts need keep their type.
export const CONVERTIBLE_BUILT_INS = {
  commission: "number", swap: "number", trade_score: "number",
  reference_timeframe: "select", opportunity_timeframe: "select", entry_timeframe: "select",
  trend_direction: "select", session: "select", setup: "select",
  emotions: "multiselect", mistakes: "multiselect", notes: "longtext",
};
