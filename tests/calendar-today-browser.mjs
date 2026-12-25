import assert from 'node:assert/strict';
import { setClock, readClock, goToMonth, closeDatePicker, phonePicker } from './support/time.mjs';
import { createServer } from 'vite';
import { chromium } from './support/browser.mjs';
const server = await createServer({ server: { host: '127.0.0.1', port: 4257, strictPort: true } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  for (const [width, timezone, instant, day, month, time] of [
    [390, 'Pacific/Kiritimati', '2026-12-31T10:30:00Z', '2027-01-01', 'Jan 2027', '00:30'],
    [1280, 'Pacific/Honolulu', '2027-01-01T05:00:00Z', '2026-12-31', 'Dec 2026', '19:00'],
    [320, 'Africa/Tunis', '2026-12-31T23:30:00Z', '2027-01-01', 'Jan 2027', '00:30'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width < 640, timezoneId: 'UTC' });
    page.setDefaultTimeout(8000);
    // Keep native Date subclassing intact: TZDate relies on its own prototype.
    await page.addInitScript(iso => {
      const NativeDate = Date;
      let now = NativeDate.parse(iso);
      function CalendarDate(...args) {
        if (!new.target) return new NativeDate(now).toString();
        return Reflect.construct(NativeDate, args.length ? args : [now], new.target);
      }
      Object.setPrototypeOf(CalendarDate, NativeDate);
      CalendarDate.prototype = NativeDate.prototype;
      CalendarDate.now = () => now;
      window.Date = CalendarDate;
      window.__setCalendarNow = next => { now = NativeDate.parse(next); };
    }, instant);
    await page.goto(`http://127.0.0.1:4257/tests/trade-form.html?tz=${encodeURIComponent(timezone)}`);
    const trigger = page.getByRole('button', { name: 'Entry date/time', exact: true });
    // New trades start on the current local day; that is checked below with the selected day.
    const before = (await trigger.innerText()).trim();
    await trigger.click();
    const calendar = page.locator('.trade-date-popover');
    assert.equal((await calendar.locator('.rdp-caption_label').innerText()).trim(), month);
    assert.equal(await calendar.locator('[data-today="true"]').getAttribute('data-day'), day, 'Today follows the selected timezone, not UTC');
    await closeDatePicker(page);
    assert.equal((await trigger.innerText()).trim(), before, 'Opening the calendar must not change the date');
    // Editing time first chooses the correct local date, even across a year boundary.
    await trigger.click();
    await setClock(calendar, 'Entry date/time', '08:15');
    await page.keyboard.press('Escape');
    await calendar.waitFor({ state: 'hidden' });
    assert.equal(await page.getByText('Save this draft?', { exact: true }).count(), 0, 'Escape after typing a time closes only the calendar');
    assert.match(await trigger.innerText(), /08:15/);
    await trigger.click();
    assert.equal(await calendar.locator('[data-selected="true"]').getAttribute('data-day'), day);
    // Now (desktop only; the phone picker has none) must also navigate back from an old displayed month.
    if (!phonePicker(page)) {
      await goToMonth(calendar, 'Mar 2025');
      await calendar.getByRole('button', { name: 'Now', exact: true }).click();
      assert.equal((await calendar.locator('.rdp-caption_label').innerText()).trim(), month);
      assert.equal(await readClock(calendar, 'Entry date/time'), time);
    }
    await calendar.getByRole('button', { name: 'Clear', exact: true }).click();
    // Reopening after midnight refreshes the current day/month without a page reload.
    await page.evaluate(next => window.__setCalendarNow(next), new Date(new Date(instant).getTime() + 86400000).toISOString());
    await trigger.click();
    const nextDay = day === '2027-01-01' ? '2027-01-02' : '2027-01-01';
    assert.equal(await calendar.locator('[data-today="true"]').getAttribute('data-day'), nextDay);
    await page.close();
  }
  console.log('PASS: single time control, timezone-aware today, desktop Now navigation and midnight refresh across UTC+14/UTC−10/Tunis.');
} finally {
  await browser?.close();
  await server.close();
}
