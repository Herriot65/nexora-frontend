// Stands in for GET/POST/PATCH /journals/<id>/options/ with the server's rules: a rename keeps the
// stored value, a removed choice is archived, and adding it back restores it. Kept across reloads.
const DEFAULTS = {
  timeframe: ['M1','M5','M15','M30','H1','H4','D1','W1','MN'].map(value => [value, value]),
  trend: [['BULLISH','Bullish'],['BEARISH','Bearish'],['RANGE','Range']],
  session: ['Asian','London','New York','London/NY Overlap','Pre-Market'].map(value => [value, value]),
};
function refuse(message) {
  const error = new Error(message);
  error.response = { status: 400, data: { label: message } };
  throw error;
}
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/** The response data for an options request, or undefined when `config` is for something else. */
export function journalOptions(config) {
  const match = config.url.match(/\/journals\/(\d+)\/options\/(?:(\d+)\/)?$/);
  if (!match) return undefined;
  const key = `fixture-journal-options:${match[1]}`;
  const rows = JSON.parse(localStorage.getItem(key) || 'null') ?? Object.entries(DEFAULTS).flatMap(([kind, list]) =>
    list.map(([value, label], position) => ({ kind, value, label, position, is_archived: false }))).map((row, index) => ({ id: index + 1, ...row }));
  const save = row => { localStorage.setItem(key, JSON.stringify(rows)); return row; };
  const clash = (kind, label, except) => rows.some(row => row !== except && row.kind === kind && !row.is_archived && (same(row.label, label) || same(row.value, label)));
  if (config.method === 'get') return rows;
  const body = JSON.parse(config.data);
  if (config.method === 'patch') {
    const row = rows.find(item => item.id === Number(match[2]));
    if (body.label !== undefined && clash(row.kind, body.label, row)) refuse('This option already exists.');
    return save(Object.assign(row, body));
  }
  const value = body.value || body.label, existing = rows.find(row => row.kind === body.kind && same(row.value, value));
  if (existing && !existing.is_archived) refuse('This option already exists.');
  if (existing) return save(Object.assign(existing, { is_archived: false, label: body.label }));
  if (clash(body.kind, body.label)) refuse('This option already exists.');
  const row = { id: rows.length + 1, kind: body.kind, value, label: body.label, position: rows.length, is_archived: false };
  rows.push(row);
  return save(row);
}
