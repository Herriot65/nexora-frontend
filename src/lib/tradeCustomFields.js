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
