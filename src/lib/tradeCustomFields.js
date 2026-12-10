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

export const isExitReasonField = field => field.field_type === 'select' && field.label.trim().toLowerCase() === 'exit reason';

export const sideFieldDirection = field => field.field_type === 'select' ? ({'buy side labels':'BUY','sell side labels':'SELL'}[field.label.trim().toLowerCase()] ?? null) : null;
