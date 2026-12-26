import { useContext, useState } from "react";
import { JournalContext } from "@/journals/JournalContext";
import { deleteBuiltInFields } from "@/api/tradeCustomFields.api";
import { useAuth } from "@/auth/useAuth";
export const fields = {
 execution: [["asset","Asset"],["side","Side"],["entry_datetime","Entry date/time"],["exit_datetime","Exit date/time"],["risk_percent","Risk"]],
 performance: [["pnl_r","PnL"],["trade-exit-reason","Exit reason"],["commission","Commission"],["swap","Swap"]],
 notes: [["notes","General trade notes"],["screenshots","Trade Screenshots"]],
 setup: [['reference_timeframe','Reference TF'],['trade_score','Trade score'],['opportunity_timeframe','Opportunity TF'],['entry_timeframe','Entry TF'],['trend_direction','Trend'],['session','Session'],['setup','Setup']],
 psychology: [['emotions','Emotion'],['mistakes','Mistake']],
};
// Notes and screenshots can go too: their saved text and images stay on each trade and come back with the field.
// Every field beside the core ones (asset, side, dates, risk, PnL) is optional. The form starts with the core
// fields only: an optional field shows once the trader adds it (shown: true), and saved values are never lost.
export const removableFields = new Set([...fields.setup, ...fields.psychology, ...fields.notes, ["trade-exit-reason"], ["commission"], ["swap"]].map(([id]) => id));
const shown = item => item?.shown === true && item.visible !== false;
export function useEntryFieldPreferences(journalId) {
 const auth = useAuth();
 const journals = useContext(JournalContext);
 const [deletedNow, setDeletedNow] = useState([]);
 const journal = journals?.journals?.find(item => String(item.id) === String(journalId));
 const deletedList = [...new Set([...(journal?.deletedFields ?? journal?.deleted_fields ?? []), ...deletedNow])];
 const isDeleted = id => deletedList.includes(id);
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
  visible: id => !removableFields.has(id) || (!isDeleted(id) && shown(preferences[id])),
  deleted: isDeleted,
  journalId,
  // Delete optional built-in fields with every value saved in them; dryRun only counts what would go.
  deleteFields: async (ids, {dryRun = false} = {}) => {
   const result = await deleteBuiltInFields(journalId, ids, {dryRun});
   if (!dryRun) { setDeletedNow(previous => [...new Set([...previous, ...ids])]); journals?.refetchJournals?.(); }
   return result;
  },
  change: (id, patch) => update({...preferences, [id]: {...preferences[id], ...patch, ...('visible' in patch ? {shown:patch.visible} : {}), ...(!removableFields.has(id) ? {visible:true} : {})}}),
  // Bring a removed field back and save that at once, for the Hidden fields list under the form.
  restore: async id => { const next = {...preferences, [id]: {...preferences[id], visible: true, shown: true}}; update(next); return save('journal', next); },
  // Take a field off the form and save that at once, as after its type changed.
  hide: async id => { const next = {...preferences, [id]: {...preferences[id], visible: false, shown: false}}; update(next); return save('journal', next); },
  reset: section => update(Object.fromEntries(Object.entries(preferences).filter(([id]) => !fields[section].some(([field]) => field === id)))),
 };
}
