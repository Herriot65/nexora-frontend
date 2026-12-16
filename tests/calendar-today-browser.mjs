import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from './support/browser.mjs';
const server = await createServer({ server: { host: '127.0.0.1', port: 4257, strictPort: true } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ headless: true });
  for (const [width, timezone, instant, day, month, year, time] of [
    [390, 'Pacific/Kiritimati', '2026-12-31T10:30:00Z', '2027-01-01', 'January', '2027', '00:30'],
    [1280, 'Pacific/Honolulu', '2027-01-01T05:00:00Z', '2026-12-31', 'December', '2026', '19:00'],
    [320, 'Africa/Tunis', '2026-12-31T23:30:00Z', '2027-01-01', 'January', '2027', '00:30'],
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
    await trigger.click();
    const calendar = page.locator('.trade-date-popover');
    assert.equal(await calendar.getByRole('combobox', { name: 'Choose the Month', exact: true }).innerText(), month);
    assert.equal(await calendar.getByRole('combobox', { name: 'Choose the Year', exact: true }).innerText(), year);
    assert.equal(await calendar.locator('[data-today="true"]').getAttribute('data-day'), day, 'Today follows the selected timezone, not UTC');
    await calendar.getByRole('button', { name: 'Done', exact: true }).click();
    assert.equal((await trigger.innerText()).trim(), 'EMPTY', 'Opening the calendar must not create a date value');
    // Editing time first chooses the correct local date, even across a year boundary.
    await trigger.click();
    const clock = calendar.getByLabel('Entry date/time – Time', { exact: true });
    assert.equal(await clock.getAttribute('type'), 'time');
    await clock.fill('08:15');
    await page.keyboard.press('Escape');
    assert.match(await trigger.innerText(), /08:15/);
    await trigger.click();
    assert.equal(await calendar.locator('[data-selected="true"]').getAttribute('data-day'), day);
    // Now must also navigate back from an old displayed month.
    await calendar.getByRole('combobox', { name: 'Choose the Year', exact: true }).click();
    await page.getByRole('option', { name: '2020', exact: true }).click();
    await calendar.getByRole('button', { name: 'Now', exact: true }).click();
    assert.equal(await calendar.getByRole('combobox', { name: 'Choose the Year', exact: true }).innerText(), year);
    assert.equal(await calendar.getByRole('combobox', { name: 'Choose the Month', exact: true }).innerText(), month);
    assert.equal(await clock.inputValue(), time);
    await calendar.getByRole('button', { name: 'Clear', exact: true }).click();
    // Reopening after midnight refreshes the current day/month without a page reload.
    await page.evaluate(next => window.__setCalendarNow(next), new Date(new Date(instant).getTime() + 86400000).toISOString());
    await trigger.click();
    const nextDay = day === '2027-01-01' ? '2027-01-02' : '2027-01-01';
    assert.equal(await calendar.locator('[data-today="true"]').getAttribute('data-day'), nextDay);
    await page.close();
  }
  console.log('PASS: single time control, timezone-aware today, Now navigation and midnight refresh across UTC+14/UTC−10/Tunis.');
} finally {
  await browser?.close();
  await server.close();
}
