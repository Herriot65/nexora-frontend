import { AlignLeft, Calendar, CircleChevronDown, Hash, Image, Link, ListChecks, Sigma, SquareCheck, Star, Type } from "lucide-react";

// One icon per custom field type, for the type lists and wherever a field's type is shown.
export const FIELD_TYPE_ICONS = {
  text: Type, number: Hash, select: CircleChevronDown, multiselect: ListChecks, date: Calendar,
  rating: Star, boolean: SquareCheck, longtext: AlignLeft, files: Image, url: Link, formula: Sigma,
};
export const withTypeIcons = types => types.map(type => ({ ...type, icon: FIELD_TYPE_ICONS[type.value] }));

// The type each built-in trade field has, so it shows the same icon as a custom field of that type.
export const BUILT_IN_FIELD_TYPES = {
  asset: "select", side: "select", entry_datetime: "date", exit_datetime: "date",
  risk_percent: "number", pnl_r: "number", status: "select",
};
// A field's icon always follows its type.
export function fieldIcon(id, definition) {
  if (definition) return FIELD_TYPE_ICONS[definition.field_type] ?? Type;
  return FIELD_TYPE_ICONS[BUILT_IN_FIELD_TYPES[id]] ?? null;
}

