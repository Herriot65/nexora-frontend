// The trade date picker types the time in each date row, in a field named "<label> – Time".
export async function setClock(scope, label, clock) {
  const input = scope.getByLabel(`${label} – Time`, { exact: true });
  await input.fill(clock);
  await input.press('Enter');
}
export async function readClock(scope, label) {
  return scope.getByLabel(`${label} – Time`, { exact: true }).inputValue();
}
