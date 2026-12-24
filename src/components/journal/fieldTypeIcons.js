import { AlignLeft, Calendar, CircleChevronDown, Hash, Image, Link, ListChecks, Sigma, SquareCheck, Star, Type } from "lucide-react";

// One icon per custom field type, for the type lists and wherever a field's type is shown.
export const FIELD_TYPE_ICONS = {
  text: Type, number: Hash, select: CircleChevronDown, multiselect: ListChecks, date: Calendar,
  rating: Star, boolean: SquareCheck, longtext: AlignLeft, files: Image, url: Link, formula: Sigma,
};
export const withTypeIcons = types => types.map(type => ({ ...type, icon: FIELD_TYPE_ICONS[type.value] }));
