// The trade date picker's clock is two fields (Hours, Minutes) inside a group named "<label> – Time".
export async function setClock(scope, label, clock) {
  const group = scope.getByRole('group', { name: `${label} – Time`, exact: true });
  const [hour, minute] = clock.split(':');
  await group.getByLabel('Hours', { exact: true }).fill(hour);
  await group.getByLabel('Minutes', { exact: true }).fill(minute);
  await group.getByLabel('Minutes', { exact: true }).blur();
}
export async function readClock(scope, label) {
  const group = scope.getByRole('group', { name: `${label} – Time`, exact: true });
  return `${await group.getByLabel('Hours', { exact: true }).inputValue()}:${await group.getByLabel('Minutes', { exact: true }).inputValue()}`;
}
