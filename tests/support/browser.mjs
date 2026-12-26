import { chromium as engine } from 'playwright';
import { existsSync } from 'node:fs';
const executablePath = process.env.CHROMIUM_PATH || (process.platform === 'linux' && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

// The trade form starts with the core fields only; the trader adds the rest. Most browser tests exercise
// those optional fields, so every test page starts with all of them added, as a trader who added them would.
// A page whose URL has "core" in its query (e.g. ?core=1) keeps the real first-run form with core fields only.
const OPTIONAL_FIELDS = ['reference_timeframe', 'trade_score', 'opportunity_timeframe', 'entry_timeframe', 'trend_direction', 'session', 'setup', 'emotions', 'mistakes', 'notes', 'screenshots', 'trade-exit-reason', 'commission', 'swap'];
function addOptionalFields(fields) {
  try { localStorage.length; } catch { return; } // about:blank and other pages without storage
  if (new URLSearchParams(location.search).has('core')) return;
  const layout = Object.fromEntries(fields.map(id => [id, { visible: true, shown: true }]));
  // Saved layouts are kept per owner: no account ("browser") and the test accounts the suites sign in with.
  for (const owner of ['browser', '1', '2', '42', '72']) {
    const key = `nexora_entry_fields:${owner}`;
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(layout));
  }
  if (localStorage.getItem('fixture-account-configuration') === null) localStorage.setItem('fixture-account-configuration', JSON.stringify({ defaults: layout }));
}
const seed = async target => { await target.addInitScript(addOptionalFields, OPTIONAL_FIELDS); return target; };
function wrapBrowser(browser) {
  return new Proxy(browser, {
    get(target, property) {
      if (property === 'newPage') return async (...args) => seed(await target.newPage(...args));
      if (property === 'newContext') return async (...args) => seed(await target.newContext(...args));
      const value = Reflect.get(target, property); return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
export const chromium = new Proxy(engine, {
  get(target, property) {
    if (property === 'launch') return async (options = {}) => wrapBrowser(await target.launch({ ...options, ...(executablePath ? { channel: undefined, executablePath } : {}), args: [...(options.args ?? []), ...(process.env.CI ? ['--no-sandbox'] : [])] }));
    const value = Reflect.get(target, property); return typeof value === 'function' ? value.bind(target) : value;
  },
});
