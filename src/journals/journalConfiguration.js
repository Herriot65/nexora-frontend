// Persistent journal configuration uses the existing backend contract.
const fields = {
  isArchived: "is_archived", name: "name", journalType: "journal_type", currency: "currency",
  startingCapital: "starting_capital", displayUnit: "display_unit",
  breakEvenMethod: "break_even_method", breakEvenValue: "break_even_value", riskCapital: "risk_capital",
  entryRiskUnit: "entry_risk_unit", entryPnlUnit: "entry_pnl_unit", ratingStyle: "rating_style",
};
export function journalPayload(values) {
  return Object.fromEntries(Object.entries(fields)
    .filter(([key]) => values[key] != null)
    .map(([key, backend]) => [backend, values[key]]));
}
export function metadataConflicts(journal, local) {
  return Object.entries(fields).flatMap(([key, backend]) => {
    if (local[key] == null) return [];
    const numeric = key === "startingCapital" || key === "breakEvenValue";
    const same = numeric && journal[backend] != null
      ? Number(local[key]) === Number(journal[backend])
      : local[key] === journal[backend];
    return same ? [] : [{ field: key, local: local[key], server: journal[backend] }];
  });
}
