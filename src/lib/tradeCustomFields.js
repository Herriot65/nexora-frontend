import { formatClock, formatDay } from "./dateDisplay.js";
import { TRADE_VARIABLES, evaluateFormula, formulaNames, parseFormula } from "./formula.js";
export const TRADE_SECTIONS = [
  {value:"execution",label:"EXECUTION"}, {value:"performance",label:"PERFORMANCE"},
  {value:"setup",label:"SETUP"}, {value:"psychology",label:"PSYCHOLOGY"},
  {value:"notes",label:"NOTES"},
];
// Types offered when making or changing a field. Link and Formula were taken out of the list
// (Dec 24); no journal had used them, and saved fields of those types would keep working.
export const CUSTOM_FIELD_TYPES = [
  {value:"text",label:"Text"}, {value:"number",label:"Number"},
  {value:"select",label:"Dropdown"}, {value:"multiselect",label:"Multi-select"},
  {value:"date",label:"Date"}, {value:"rating",label:"Rating"}, {value:"boolean",label:"Checkbox"},
  {value:"longtext",label:"Long text"}, {value:"files",label:"Images"},
];
// Every type a saved field can have, for showing its name.
export const ALL_FIELD_TYPES = [...CUSTOM_FIELD_TYPES, {value:"url",label:"Link"}, {value:"formula",label:"Formula"}];
// The type list for one field: the offered types, plus its own type if that is no longer offered.
export const fieldTypeChoices = current => CUSTOM_FIELD_TYPES.some(type => type.value === current) ? CUSTOM_FIELD_TYPES : [...CUSTOM_FIELD_TYPES, ...ALL_FIELD_TYPES.filter(type => type.value === current)];
// Types that take the full width of the form, like the notes.
export const WIDE_FIELD_TYPES = new Set(["longtext","files"]);
const docText = node => !node ? "" : node.text ?? (node.content ?? []).map(docText).join(node.type === "paragraph" ? "" : " ");
export const OPTION_FIELD_TYPES = new Set(["select","multiselect"]);
export const NUMBER_FORMATS = [
  {value:"plain",label:"Number"}, {value:"percent",label:"Percent (%)"}, {value:"currency",label:"Money ($)"}, {value:"r",label:"R multiple"},
];
export const RATING_STYLES = [{value:"stars",label:"Stars (1 to 5)"}, {value:"score",label:"Score (0 to 10)"}];
const CONFIG_DEFAULTS = {number:{format:"plain",decimals:2}, rating:{style:"stars"}, date:{time:false}, formula:{expression:"",format:"plain",decimals:2}};
// A field's type settings, with defaults for anything an older server did not send.
export function fieldConfig(field) {
  return {...(CONFIG_DEFAULTS[field?.field_type] ?? {}), ...(field?.config ?? {})};
}
// How a stored value reads in tables, Breakdown rows and summaries.
export function formatCustomValue(field, value, {currency = "$"} = {}) {
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)) return "";
  const config = fieldConfig(field);
  switch (field?.field_type) {
    case "multiselect": return (Array.isArray(value) ? value : [value]).map(item => optionLabel(field, item)).join(", ");
    case "select": return optionLabel(field, value);
    case "boolean": return value ? "Yes" : "No";
    case "url": return String(value);
    case "longtext": return docText(value).trim().replace(/\s+/g, " ");
    case "files": return `${value.length} ${value.length === 1 ? "image" : "images"}`;
    case "rating": return config.style === "stars" ? "★".repeat(Number(value)) : `${value} / 10`;
    case "formula":
    case "number": {
      const number = Number(value);
      if (!Number.isFinite(number)) return String(value);
      const text = number.toLocaleString(undefined, {minimumFractionDigits: config.decimals, maximumFractionDigits: config.decimals});
      return config.format === "percent" ? `${text}%` : config.format === "currency" ? `${currency}${text}` : config.format === "r" ? `${text}R` : text;
    }
    case "date": {
      if (String(value).includes("/")) return String(value).split("/").map(part => formatCustomValue(field, part)).join(" → ");
      const [day, clock] = String(value).split("T");
      const date = new Date(`${day}T00:00:00Z`);
      if (!Number.isFinite(date.getTime())) return String(value);
      const text = formatDay(date);
      return clock ? `${text} ${formatClock(clock.slice(0,5))}` : text;
    }
    default: return String(value);
  }
}
// Whether a form value has the shape its field type holds. A draft saved before the field's type
// changed can still hold the old shape; its control then shows empty instead of breaking.
export function fitsFieldType(type, value) {
  if (value === null || value === undefined || value === "") return true;
  switch (type) {
    case "multiselect": case "files": return Array.isArray(value);
    case "longtext": return typeof value === "object" && !Array.isArray(value);
    case "boolean": return typeof value === "boolean";
    case "number": case "rating": return (typeof value === "number" || typeof value === "string") && Number.isFinite(Number(value));
    case "date": return typeof value === "string" && /^\d{4}-\d{2}-\d{2}(T|$)/.test(value);
    default: return typeof value === "string" || typeof value === "number";
  }
}
export function customFieldOptions(text) {
  return [...new Set(text.split(/[\n,]/).map(value=>value.trim()).filter(Boolean))];
}

// Built-in features find their custom field by role, so a renamed field stays connected.
// Fields from a backend without roles (or created by an older client) are still matched
// by their original label until they are given a role. The exit reason built-in was removed
// (2026-12-26): a field the trader names "Exit reason" is their own, and only a field that
// still carries the old role is left off until the erase removes it.
const LEGACY_LABELS = {side_buy:'buy side labels', side_sell:'sell side labels'};
export const ROLE_FIELDS = {
  side_buy: {section:'execution', label:'BUY side labels'},
  side_sell: {section:'execution', label:'SELL side labels'},
};
export function fieldRole(field) {
  if (!field) return null;
  if (field.role) return field.role;
  if (field.field_type !== 'select' || typeof field.label !== 'string') return null;
  const label = field.label.trim().toLowerCase();
  return Object.keys(LEGACY_LABELS).find(role => LEGACY_LABELS[role] === label) ?? null;
}
// A field that carries the role wins over an older field that only has the matching label.
export const findRoleField = (fields = [], role) => fields.find(field => field.role === role) ?? fields.find(field => fieldRole(field) === role) ?? null;

export const isExitReasonField = field => fieldRole(field) === 'exit_reason';

export const sideFieldDirection = field => ({side_buy:'BUY', side_sell:'SELL'})[fieldRole(field)] ?? null;
export const sideRole = direction => direction === 'SELL' ? 'side_sell' : 'side_buy';

// Entry form field order, under the same rule the backend applies: core keys,
// screenshots, exit reason and custom-<id>, each once, at most 200.
const ORDER_ID = /^(?:[a-z][a-z_-]{0,39}|custom-\d{1,12})$/;
export function cleanFieldOrder(values) {
  return [...new Set((Array.isArray(values) ? values : []).filter(value => typeof value === 'string' && ORDER_ID.test(value)))].slice(0, 200);
}

// Dropdown choices have stable IDs: {id, label, archived}. Trades store the ID, so a renamed
// choice is renamed on every past trade. Older data (plain strings, trades holding the text)
// reads as items whose ID is the text itself, so both shapes work side by side.
export function optionItems(field) {
  return (Array.isArray(field?.options) ? field.options : []).flatMap(option => {
    if (typeof option === 'string') return [{id: option, label: option, archived: false}];
    if (option && typeof option.id === 'string' && typeof option.label === 'string') return [{id: option.id, label: option.label, archived: !!option.archived}];
    return [];
  });
}
// UI components keep working with the list of active labels in `options`;
// `optionItems` keeps every choice, archived ones included.
// Custom fields a formula can read: numbers, ratings, checkboxes (1 or 0) and other formulas.
export const FORMULA_SOURCE_TYPES = new Set(["number","rating","boolean","formula"]);
export function formulaNameList(fields = [], self = null) {
  return [...Object.keys(TRADE_VARIABLES), ...fields.filter(field => FORMULA_SOURCE_TYPES.has(field.field_type) && String(field.id) !== String(self?.id)).map(field => field.label)];
}
// Checks a formula's syntax and names; returns an error message, or "".
export function formulaProblem(expression, fields = [], self = null) {
  try {
    const known = new Set(formulaNameList(fields, self).map(name => name.toLowerCase()));
    const unknown = [...formulaNames(parseFormula(expression))].find(name => !known.has(name.toLowerCase()));
    return unknown ? `There is no field named {${unknown}}.` : "";
  } catch (error) { return error.message; }
}
// Works out a formula field for one trade (or the form's current values).
export function computeFormula(field, trade, fields = [], depth = 0) {
  if (depth > 5) return null;
  let tree;
  try { tree = parseFormula(fieldConfig(field).expression); } catch { return null; }
  const byName = new Map(fields.map(item => [item.label.toLowerCase(), item]));
  return evaluateFormula(tree, name => {
    if (TRADE_VARIABLES[name]) return TRADE_VARIABLES[name](trade);
    const source = byName.get(name.toLowerCase());
    if (!source || String(source.id) === String(field.id) || !FORMULA_SOURCE_TYPES.has(source.field_type)) return null;
    if (source.field_type === "formula") return computeFormula(source, trade, fields, depth + 1);
    const value = trade.custom_fields?.[String(source.id)];
    if (source.field_type === "boolean") return value === true ? 1 : value === false ? 0 : null;
    const number = value === null || value === undefined || value === "" ? null : Number(value);
    return Number.isFinite(number) ? number : null;
  });
}
export function normalizeField(field) {
  if (!field || !OPTION_FIELD_TYPES.has(field.field_type)) return field;
  const items = optionItems(field);
  // A server without option IDs sends plain strings and expects plain strings back.
  const legacyOptions = field.field_type === 'select' && Array.isArray(field.options) && field.options.length > 0 && field.options.every(option => typeof option === 'string');
  return {...field, optionItems: items, legacyOptions, options: items.filter(item => !item.archived).map(item => item.label)};
}
const itemsOf = field => field?.optionItems ?? optionItems(field);
// What to show for a stored value: the choice's current label, or the value itself.
export function optionLabel(field, value) {
  if (typeof value !== 'string' || !value) return value;
  return itemsOf(field).find(item => item.id === value)?.label ?? value;
}
// What to store for a picked label: its choice ID (an active choice first).
export function optionId(field, label) {
  if (typeof label !== 'string' || !label) return label;
  const items = itemsOf(field);
  return (items.find(item => !item.archived && item.label === label) ?? items.find(item => item.label === label) ?? items.find(item => item.id === label))?.id ?? label;
}
// Turn the edited list of labels into what the server needs: a kept or renamed choice
// carries its ID, a new one is just its label. A rename keeps its place in the list.
export function optionPayload(field, labels) {
  if (field?.legacyOptions) return labels;
  const active = itemsOf(field).filter(item => !item.archived);
  const wanted = new Set(labels);
  const used = new Set();
  return labels.map((label, index) => {
    const same = active.find(item => item.label === label && !used.has(item.id));
    if (same) { used.add(same.id); return {id: same.id, label}; }
    const renamed = active[index];
    if (renamed && !wanted.has(renamed.label) && !used.has(renamed.id)) { used.add(renamed.id); return {id: renamed.id, label}; }
    return label;
  });
}

// Removed choices that trades still use, for the Archived list in the field settings.
export function archivedChoices(field) {
  return itemsOf(field).filter(item => item.archived).map(item => ({value: item.label, label: item.label}));
}
