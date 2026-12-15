import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from './support/browser.mjs';
const server = await createServer({ server: { host: '127.0.0.1', port: 4255, strictPort: true } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  for (const width of [320, 390, 1280]) {
    const mobile = width < 640;
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4255/tests/trade-form.html?edit=1');
    for (const label of ['Entry date/time', 'Exit date/time']) {
      await page.getByRole('button', { name: label, exact: true }).click();
      const calendar = page.locator('.trade-date-popover');
      await calendar.getByRole('button', { name: 'Clear', exact: true }).click();
      assert.equal((await page.getByRole('button', { name: label, exact: true }).innerText()).trim(), 'EMPTY');
      await page.getByRole('button', { name: label, exact: true }).click();
      await calendar.getByRole('combobox', { name: 'Choose the Year', exact: true }).click();
      await page.getByRole('option', { name: '2026', exact: true }).click();
      await calendar.getByRole('combobox', { name: 'Choose the Month', exact: true }).click();
      await page.getByRole('option', { name: 'December', exact: true }).click();
      await calendar.getByRole('button', { name: label.startsWith('Exit') ? /December 6th, 2026/ : /December 5th, 2026/ }).click();
      await calendar.getByRole('textbox', { name: `${label} hour`, exact: true }).fill('14');
      await calendar.getByRole('textbox', { name: `${label} minute`, exact: true }).fill('27');
      await calendar.getByRole('textbox', { name: `${label} hour`, exact: true }).fill('15');
      await calendar.getByRole('button', { name: label.startsWith('Exit') ? /December 6th, 2026/ : /December 5th, 2026/ }).click();
      // Done must commit the active input, without requiring Tab first.
      if (mobile) await calendar.getByRole('button', { name: 'Done', exact: true }).tap();
      else await calendar.getByRole('button', { name: 'Done', exact: true }).click();
      assert.match(await page.getByRole('button', { name: label, exact: true }).innerText(), /15:27/);
      await page.getByRole('button', { name: label, exact: true }).click();
      assert.equal(await calendar.getByRole('textbox', { name: `${label} hour`, exact: true }).inputValue(), '15');
      assert.equal(await calendar.getByRole('textbox', { name: `${label} minute`, exact: true }).inputValue(), '27');
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Entry date/time', exact: true }).click();
    await page.getByRole('textbox', { name: 'Entry date/time minute', exact: true }).fill('42');
    await page.keyboard.press('Escape');
    assert.match(await page.getByRole('button', { name: 'Entry date/time', exact: true }).innerText(), /15:42/, 'Dismissing the picker must retain the active time edit');
    await page.getByRole('button', { name: 'Save Trade', exact: true }).click();
    await page.locator('[data-slot="sheet-content"]').waitFor({ state: 'hidden' });
    const saved = await page.evaluate(() => window.__tradePayload);
    assert.match(saved.entry_datetime, /^2026-12-05T15:42:/);
    assert.match(saved.exit_datetime, /^2026-12-06T15:27:/);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: calendar date and time selection persists for entry/exit on desktop and touch.');
} finally {
  await browser?.close();
  await server.close();
}
