import { effectiveStatus, tradeAmount, setupLabel, sessionLabel, breakEvenThresholdR } from './analytics.js';
import { computeFormula, fieldConfig, formatCustomValue } from './tradeCustomFields.js';

export const BREAKDOWN_FIELDS = [
  ['setup', 'Setup'], ['emotions', 'Emotion'], ['mistakes', 'Mistake'],
  ['session', 'Session'], ['entry_timeframe', 'Entry timeframe'],
  ['opportunity_timeframe', 'Opportunity timeframe'], ['reference_timeframe', 'Reference timeframe'],
  ['trend_direction', 'Trend'], ['side', 'Side'],
];
export const UNTAGGED = { mistakes: 'No mistake', emotions: 'No emotion logged' };
// Custom fields whose values group trades: choices, checkboxes, ratings, dates and numbers.
export const BREAKDOWN_CUSTOM_TYPES = new Set(['select', 'multiselect', 'boolean', 'rating', 'date', 'number', 'formula']);
export const customBreakdownFields = (fields = []) => fields.filter(field => BREAKDOWN_CUSTOM_TYPES.has(field.field_type) && !field.role).map(field => [`custom:${field.id}`, field.label, {...field, allFields: fields}]);
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// Numbers fall into ranges, so a handful of rows compare like results; dates group by weekday.
function customLabels(trade, field) {
  const value = field.field_type === 'formula' ? computeFormula(field, trade, field.allFields ?? [field]) : trade.custom_fields?.[String(field.id)];
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return ['Empty'];
  if (field.field_type === 'multiselect') return [...new Set((Array.isArray(value) ? value : [value]).map(item => formatCustomValue(field, [item])))];
  if (field.field_type === 'date') {
    const day = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
    return Number.isFinite(day.getTime()) ? [WEEKDAYS[day.getUTCDay()]] : ['Empty'];
  }
  if (field.field_type === 'number' || field.field_type === 'formula') {
    const number = Number(value), config = fieldConfig(field);
    if (!Number.isFinite(number)) return ['Empty'];
    const step = config.format === 'percent' ? 10 : config.format === 'r' ? 1 : 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(number) || 1)));
    const low = Math.floor(number / step) * step;
    return [`${formatCustomValue(field, low)} to ${formatCustomValue(field, low + step)}`];
  }
  return [formatCustomValue(field, value)];
}
const label = value => typeof value === 'object' && value !== null ? value.label ?? value.name : value;
export function categoryLabels(trade, field, definition) {
  if (definition) return customLabels(trade, definition);
  if (field === 'setup') return [setupLabel(trade.setup) || 'Unassigned'];
  if (field === 'session') return [trade.session ? sessionLabel(trade.session) : 'Unassigned'];
  const value = trade[field];
  const labels = [...new Set((Array.isArray(value) ? value : [value]).map(label).filter(v => v !== null && v !== undefined && v !== '').map(String))];
  // Untagged trades form their own row, so tagged trades can be compared with clean ones.
  return labels.length || !UNTAGGED[field] ? labels : [UNTAGGED[field]];
}
function summarize(name, trades) {
  const values = trades.map(t => t.value).sort((a,b) => a-b);
  const n = values.length, total = values.reduce((a,b) => a+b,0);
  const wins = trades.filter(t => t.status === 'WIN'), losses = trades.filter(t => t.status === 'LOSS');
  const decided = wins.length + losses.length;
  return {name, n, total, mean:total/n, wins:wins.length, losses:losses.length,
    be:n-decided, winRate:wins.length/n*100, decidedWinRate:decided ? wins.length/decided*100 : null,
    avgWin:wins.length ? wins.reduce((s,t)=>s+t.value,0)/wins.length : null,
    avgLoss:losses.length ? losses.reduce((s,t)=>s+t.value,0)/losses.length : null,
    min:values[0], q1:quantile(values,.25), median:quantile(values,.5), q3:quantile(values,.75), max:values[n-1]};
}
function quantile(values, p) {
  const index = (values.length - 1) * p, lower = Math.floor(index);
  return values[lower] + (values[Math.ceil(index)] - values[lower]) * (index - lower);
}
export function buildBreakdown(trades, field, journal = {}, definition = null) {
  const groups = new Map(), eligible = [];
  let excluded = 0, unassigned = 0;
  for (const trade of trades) {
    const value = tradeAmount(trade, 'R', Number(journal.startingCapital ?? journal.starting_capital ?? 0));
    const status = effectiveStatus(trade, breakEvenThresholdR(journal));
    if (trade.pnl_r == null || status === 'OPEN' || value === null || !Number.isFinite(value)) { excluded++; continue; }
    eligible.push({value, status});
    const labels = categoryLabels(trade, field, definition);
    if (!labels.length) { unassigned++; continue; }
    for (const name of labels) {
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push({value, status});
    }
  }
  const rows = [...groups].map(([name, trades]) => ({...summarize(name, trades), untagged: name === UNTAGGED[field]}))
    .sort((a,b)=>b.mean-a.mean || b.n-a.n || a.name.localeCompare(b.name));
  return {rows, excluded, unassigned, overall: eligible.length ? summarize('All', eligible) : null};
}
