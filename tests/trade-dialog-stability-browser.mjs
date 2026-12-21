import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from './support/browser.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 4256, strictPort: true } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  for (const width of [320, 390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width < 640 });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Model slower mobile storage so the in-progress autosave state is observable.
    await page.addInitScript(() => {
      const transaction = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (...args) {
        const tx = transaction.apply(this, args);
        if (args[1] === 'readwrite') Object.defineProperty(tx, 'oncomplete', {
          set(callback) { tx.addEventListener('complete', event => setTimeout(() => callback.call(tx, event), 120)); },
        });
        return tx;
      };
    });
    await page.goto('http://127.0.0.1:4256/tests/trade-form.html?edit=1');
    const risk = page.getByRole('spinbutton', { name: 'Risk (%)', exact: true });
    await risk.waitFor();
    await page.waitForFunction(() => !document.querySelector('#trade-risk').disabled && !document.querySelector('#trade-risk').closest('fieldset').disabled);
    await risk.focus();
    const original = await risk.elementHandle();
    await page.evaluate(() => {
      const body = document.querySelector('[data-slot="sheet-body"]');
      window.__dialogFrames = [];
      window.__observeDialog = true;
      function sample() {
        if (!window.__observeDialog) return;
        window.__dialogFrames.push(body.getBoundingClientRect().top);
        requestAnimationFrame(sample);
      }
      sample();
    });
    await risk.fill('');
    await risk.pressSequentially('12.5', { delay: 180 });
    await page.getByRole('status').filter({ hasText: 'Draft saved' }).waitFor();
    await risk.press('End');
    await risk.pressSequentially('6');
    await page.waitForTimeout(900);
    assert.equal(await original.evaluate(node => node.isConnected && node === document.activeElement), true, 'Typing and autosave retain the original input and focus');
    assert.equal(await risk.inputValue(), '12.56');
    const positions = await page.evaluate(() => { window.__observeDialog = false; return window.__dialogFrames; });
    assert.ok(Math.max(...positions) - Math.min(...positions) < 1, `Autosave must not move the form at ${width}px: ${Math.min(...positions)}–${Math.max(...positions)}`);
    // A picker remains open and its search survives the next autosave as well.
    await risk.fill('3');
    await page.getByRole('combobox', { name: 'Asset', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Asset options', exact: true });
    const search = picker.getByRole('combobox', { name: 'Search Asset', exact: true });
    await search.fill('EUR');
    await page.waitForTimeout(900);
    assert.equal(await picker.isVisible(), true);
    assert.equal(await search.inputValue(), 'EUR');
    await page.keyboard.press('Escape');
    const notes = page.getByRole('textbox', { name: 'General trade notes', exact: true });
    await notes.fill('');
    const originalNotes = await notes.elementHandle();
    await notes.pressSequentially('Plan for this trade', { delay: 60 });
    await page.waitForTimeout(900);
    assert.equal(await originalNotes.evaluate(node => node.isConnected && node === document.activeElement), true, 'Notes retain focus across autosave');
    assert.equal(await notes.innerText(), 'Plan for this trade');
    await page.reload();
    await page.waitForFunction(() => document.querySelector('[aria-label="General trade notes"]')?.textContent === 'Plan for this trade');
    assert.equal(await risk.inputValue(), '3', 'Autosave still recovers the edited fields after reload');
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: trade dialog layout, typed values, focus and open picker search stay stable through repeated autosaves at 320/390/1280px.');
} finally {
  await browser?.close();
  await server.close();
}
