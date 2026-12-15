export function readScope(value, fallback = "all") {
  const scope = value ?? fallback;
  return scope === "all" || /^[1-9]\d*$/.test(String(scope)) ? String(scope) : "all";
}
export function scopeHref(path, scope, search = "") {
  const params = new URLSearchParams(search);
  params.delete("tab");
  params.set("journal", readScope(scope));
  return `${path}?${params}`;
}
export function legacyJournalHref(id, search) {
  const params = new URLSearchParams(search);
  const tab = params.get("tab") ?? "trades";
  const path = { overview: "/dashboard", trades: "/trades", analytics: "/analytics", breakdown: "/analytics", settings: `/journals/${id}/settings`, "custom-fields": `/journals/${id}/settings` }[tab] ?? "/trades";
  params.delete("tab");
  if (tab === "breakdown" || tab === "custom-fields") params.set("view", tab);
  return scopeHref(path, String(id), params);
}
