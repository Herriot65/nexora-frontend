// The trade date picker types the time in each date row, in a field named "<label> – Time".
export async function setClock(scope, label, clock) {
  const input = scope.getByLabel(`${label} – Time`, { exact: true });
  await input.fill(clock);
  await input.press('Enter');
}
export async function readClock(scope, label) {
  return scope.getByLabel(`${label} – Time`, { exact: true }).inputValue();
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
