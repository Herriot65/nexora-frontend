export const TRADE_SECTIONS = [
  {value:"execution",label:"EXECUTION"}, {value:"performance",label:"PERFORMANCE"},
  {value:"setup",label:"SETUP"}, {value:"psychology",label:"PSYCHOLOGY"},
  {value:"notes",label:"NOTES"},
];
export const CUSTOM_FIELD_TYPES = [
  {value:"text",label:"Text"}, {value:"number",label:"Number"},
  {value:"select",label:"Dropdown"}, {value:"boolean",label:"Yes / no"},
];
export function customFieldOptions(text) {
  return [...new Set(text.split(/[\n,]/).map(value=>value.trim()).filter(Boolean))];
}

// Built-in features find their custom field by role, so a renamed field stays connected.
// Fields from a backend without roles (or created by an older client) are still matched
// by their original label until they are given a role.
const LEGACY_LABELS = {exit_reason:'exit reason', side_buy:'buy side labels', side_sell:'sell side labels'};
export const ROLE_FIELDS = {
  exit_reason: {section:'performance', label:'Exit reason'},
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
export function normalizeField(field) {
  if (!field || field.field_type !== 'select') return field;
  const items = optionItems(field);
  // A server without option IDs sends plain strings and expects plain strings back.
  const legacyOptions = Array.isArray(field.options) && field.options.length > 0 && field.options.every(option => typeof option === 'string');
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
