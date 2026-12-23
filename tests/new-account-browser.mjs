// A new account starts with the welcome screen on every main page. Isolated API fixtures only.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from './support/browser.mjs';
const origin = 'http://127.0.0.1:4297';
const server = await createServer({ define: { 'import.meta.env.VITE_USE_MOCK': JSON.stringify('false') }, server: { host: '127.0.0.1', port: 4297, strictPort: true } });
await server.listen();
let browser;
try {
  await mkdir('artifacts/new-account', { recursive: true });
  browser = await chromium.launch({ headless: true });
  const errors = [];
  async function open(width, journals, failing = false) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 640, colorScheme: 'dark' });
    await context.addInitScript(() => { localStorage.setItem('access', 'new-account'); localStorage.setItem('nexora_language', 'en-US'); });
    await context.route(url => url.pathname.startsWith('/api/'), route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/auth/me/') return route.fulfill({ json: { id: 1, email: 'new@example.test', first_name: 'Alex', timezone: 'UTC' } });
      if (path === '/api/journals/') {
        if (failing) return route.fulfill({ status: 503, json: { detail: 'Temporary test outage' } });
        if (route.request().method() === 'POST') {
          const created = { currency: 'USD', starting_capital: '0.00', break_even_method: 'ratio', break_even_value: '0', is_archived: false, ...route.request().postDataJSON(), id: 7 };
          journals.push(created);
          return route.fulfill({ status: 201, json: created });
        }
        return route.fulfill({ json: journals });
      }
      if (path.endsWith('/trades/')) return route.fulfill({ json: { count: 0, results: [], next: null, previous: null } });
      if (path.includes('/drafts/')) return route.fulfill({ status: 404, json: { detail: 'Not found' } });
      return route.fulfill({ json: [] });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.push(error.message));
    return page;
  }
  for (const width of [390, 1280]) {
    const page = await open(width, []);
    const welcome = page.getByRole('heading', { name: 'Welcome, Alex!', exact: true });
    for (const path of ['analytics', 'trades', 'journals', 'dashboard']) {
      await page.goto(`${origin}/${path}`);
      await welcome.waitFor();
      assert.equal(await page.getByText('No data yet', { exact: true }).count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    await page.screenshot({ path: `artifacts/new-account/welcome-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Create your first journal', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'New Journal', exact: true });
    await dialog.getByLabel('Journal Name', { exact: true }).fill('First journal');
    await dialog.getByRole('button', { name: 'Create Journal', exact: true }).click();
    await page.waitForURL(/\/trades\?journal=7/);
    await page.getByRole('heading', { name: 'Trades', exact: true, level: 1 }).waitFor();
    await dialog.waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'New Trade', exact: true }).click();
    await page.locator('[data-slot="sheet-content"]').waitFor();
    await page.context().close();
  }
  // Only a truly empty account is new: archived journals and failed loads keep the normal dashboard.
  for (const page of [await open(1280, [{ id: 1, name: 'Old', journal_type: 'trading', currency: 'USD', starting_capital: '0.00', is_archived: true }]), await open(1280, [], true)]) {
    await page.goto(`${origin}/dashboard`);
    await page.getByRole('heading', { name: 'No data yet', exact: true }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Welcome, Alex!', exact: true }).count(), 0);
    await page.context().close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS: new accounts see the welcome screen first and reach their first journal; archived-only accounts and outages do not.');
} finally {
  await browser?.close();
  await server.close();
}
