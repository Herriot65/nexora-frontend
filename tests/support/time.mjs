// The trade date picker types each time in a field named "<label> – Time". On desktop that field sits
// in the date row. On phones (under 640px) the row shows a "<label> – Time" button instead, which opens
// hour and minute wheels with the typed field under them; tapping the button again goes back to the days.
const typedTime = (scope, label) => scope.locator(`input[aria-label="${label} – Time"]`);
const timeButton = (scope, label) => scope.locator(`button[aria-label="${label} – Time"]`);
const pageOf = scope => typeof scope.page === 'function' ? scope.page() : scope;
export const phonePicker = scope => pageOf(scope).viewportSize().width < 640;

export async function setClock(scope, label, clock) {
  const input = typedTime(scope, label);
  const wheels = !(await input.count());
  if (wheels) await timeButton(scope, label).click();
  await input.fill(clock);
  await input.press('Enter');
  // Leave the days showing, as on desktop, so the next step can pick a day.
  if (wheels) await timeButton(scope, label).click();
}
export async function readClock(scope, label) {
  const input = typedTime(scope, label);
  if (await input.count()) return input.inputValue();
  return (await timeButton(scope, label).innerText()).trim();
}
// Desktop confirms with Done; the phone sheet has no Done for the dates and closes with Escape.
export async function closeDatePicker(scope) {
  const page = pageOf(scope), picker = page.locator('.trade-date-popover');
  if (phonePicker(page)) await page.keyboard.press('Escape');
  else await picker.getByRole('button', { name: 'Done', exact: true }).click();
  await picker.waitFor({ state: 'hidden' });
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Moves the trade calendar to a month ("Dec 2026") with its previous and next arrows.
export async function goToMonth(calendar, target) {
  const index = text => { const [month, year] = text.trim().split(' '); return Number(year) * 12 + MONTHS.indexOf(month); };
  const caption = calendar.locator('.rdp-caption_label');
  for (let step = 0; step < 60; step++) {
    const distance = index(target) - index(await caption.innerText());
    if (!distance) return;
    await calendar.getByRole('button', { name: distance > 0 ? 'Go to the Next Month' : 'Go to the Previous Month', exact: true }).click();
  }
  throw new Error(`Could not reach ${target}`);
}
