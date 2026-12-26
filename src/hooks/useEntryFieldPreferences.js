import { useState } from "react";
import { useAuth } from "@/auth/useAuth";
export const fields = {
 execution: [["asset","Asset"],["side","Side"],["entry_datetime","Entry date/time"],["exit_datetime","Exit date/time"],["risk_percent","Risk"]],
 performance: [["pnl_r","PnL"]],
};
// The trade form holds the core fields only (asset, side, dates, risk, PnL); every other field is one the
// trader adds. The optional built-in fields were removed from Nexora on 2026-12-26.
export const removableFields = new Set();
const shown = item => item?.shown === true && item.visible !== false;
export function useEntryFieldPreferences(journalId) {
 const auth = useAuth();
 const owner = auth?.user?.id ?? auth?.user?.email ?? 'browser';
 const legacyKey = `nexora_entry_fields:${owner}`;
 const key = `${legacyKey}:journal:${journalId ?? 'none'}`;
 const [stored, setStored] = useState({});
 const [saving, setSaving] = useState(false);
 const [error, setError] = useState('');
 const account = auth?.user?.entry_configuration ?? {};
 const read = storageKey => {
  try {
   const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
   return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch { return null; }
 };
 const savedKey = `${key}:saved`;
 const baseline = (auth?.updatePreferences ? account.journals?.[String(journalId)] ?? account.defaults : read(savedKey)) ?? read(legacyKey) ?? {};
 const normalize = value => Object.fromEntries(Object.values(fields).flat().map(([id, label]) => {
  const item = value[id] ?? {};
  return [id, {label: typeof item.label === 'string' ? item.label.trim() || label : label, visible: !removableFields.has(id) || shown(item)}];
 }));
 const cached = Object.hasOwn(stored, key) ? stored[key] : read(key);
 const preferences = cached ?? baseline;
 const dirty = JSON.stringify(normalize(preferences)) !== JSON.stringify(normalize(baseline));
 const clearDraft = () => {
  setStored(previous => ({...previous,[key]:null}));
  try { localStorage.removeItem(key); } catch { /* Session state still updates. */ }
 };
 const discard = () => { clearDraft();setError(''); };
 const update = next => {
  setStored(previous => ({...previous, [key]: next}));
  setError('');
  try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session preferences still work. */ }
 };
 const save = async (scope, values = preferences) => {
  setSaving(true);setError('');
  try {
   if (!auth?.updatePreferences || !journalId) {
    // Isolated previews and offline drafts remain usable without an account.
    try { localStorage.setItem(savedKey, JSON.stringify(values)); } catch { throw new Error('Storage unavailable'); }
    if (scope === 'future') {
     try { localStorage.setItem(legacyKey, JSON.stringify(values)); } catch { throw new Error('Storage unavailable'); }
    }
    clearDraft();
    return true;
   }
   await auth.updatePreferences({entry_configuration_update:{scope,journal_id:Number(journalId),fields:values}});
   clearDraft();
   return true;
  } catch {
   setError('Could not save your configuration. Your edits are kept here. Please try again.');
   return false;
  } finally { setSaving(false); }
 };
 return {preferences, dirty, discard, save, saving, error, accountBacked:!!auth?.updatePreferences,
  label: (id, fallback) => typeof preferences[id]?.label === 'string' && preferences[id].label.trim() || fallback,
  visible: id => !removableFields.has(id) || shown(preferences[id]),
  journalId,
  change: (id, patch) => update({...preferences, [id]: {...preferences[id], ...patch, ...('visible' in patch ? {shown:patch.visible} : {}), ...(!removableFields.has(id) ? {visible:true} : {})}}),
  // Bring a removed field back and save that at once, for the Hidden fields list under the form.
  restore: async id => { const next = {...preferences, [id]: {...preferences[id], visible: true, shown: true}}; update(next); return save('journal', next); },
  // Take a field off the form and save that at once, as after its type changed.
  hide: async id => { const next = {...preferences, [id]: {...preferences[id], visible: false, shown: false}}; update(next); return save('journal', next); },
  reset: section => update(Object.fromEntries(Object.entries(preferences).filter(([id]) => !fields[section].some(([field]) => field === id)))),
 };
}
