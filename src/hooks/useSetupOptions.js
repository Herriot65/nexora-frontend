import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '@/auth/useAuth';
import api from '@/api/axios';
import { USE_MOCK } from '@/mocks/mockData';

export const SETUP_OPTIONS = {
  timeframes: { label: 'Timeframes', kind: 'timeframe', maxLength: 10, defaults: ['M1','M5','M15','M30','H1','H4','D1','W1','MN'].map(value => ({value,label:value})) },
  trends: { label: 'Trend', kind: 'trend', maxLength: 20, defaults: [{value:'BULLISH',label:'Bullish'},{value:'BEARISH',label:'Bearish'},{value:'RANGE',label:'Range'}] },
  sessions: { label: 'Session', kind: 'session', maxLength: 50, defaults: ['Asian','London','New York','London/NY Overlap','Pre-Market'].map(value => ({value,label:value})) },
};

// Each journal keeps its own lists on the server. A trade stores the choice's value, which never
// changes, so renaming a choice renames it on every past trade, and removing one archives it.
// A server without the lists (older backend) falls back to the list kept in this browser.

const memory = new Map(), listeners = new Set();
const notify = () => listeners.forEach(fn => fn());
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function readLocal(key) { if (memory.has(key)) return memory.get(key); try { return localStorage.getItem(key); } catch { return null; } }
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key === null || event.key.startsWith('nexora_setup_options:')) {
    if (event.key === null) memory.clear(); else memory.delete(event.key);
    notify();
  }
});
function decode(raw, kind) {
  const config = SETUP_OPTIONS[kind];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return config.defaults;
    const seen = new Set();
    return parsed.slice(0,100).filter(item => {
      if (typeof item?.value !== 'string' || typeof item.label !== 'string' || !item.value.trim() || !item.label.trim() || item.value.length > config.maxLength || item.label.length > config.maxLength || item.value === '__not_set__' || seen.has(item.value.toLowerCase())) return false;
      seen.add(item.value.toLowerCase()); return true;
    });
  } catch { return config.defaults; }
}
function checkLabel(kind, label) {
  if (typeof label !== 'string' || !label.trim() || label === '__not_set__' || label.length > SETUP_OPTIONS[kind].maxLength) throw new Error('Enter a valid option name.');
}

// Server lists, cached per journal: {status: 'loading'|'ready'|'error', rows}.
const journals = new Map();
let serverMissing = USE_MOCK;
const errorText = error => error?.response?.data?.label?.[0] ?? error?.response?.data?.label ?? error?.response?.data?.detail ?? error?.message ?? 'Unable to save this option.';
function setJournal(journalId, value) { journals.set(String(journalId), value); notify(); }
async function load(journalId) {
  const key = String(journalId);
  const current = journals.get(key);
  if (current?.promise) return current.promise;
  const promise = api.get(`/journals/${journalId}/options/`).then(({data}) => {
    setJournal(key, {status:'ready', rows:Array.isArray(data) ? data : []});
  }).catch(error => {
    if (error?.response?.status === 404 || error?.response?.status === 405) serverMissing = true;
    setJournal(key, {status: serverMissing ? 'missing' : 'error', rows:[]});
  });
  journals.set(key, {...(current ?? {status:'loading', rows:[]}), promise});
  return promise;
}
function upsert(journalId, row) {
  const key = String(journalId), current = journals.get(key);
  if (!current) return;
  const rows = current.rows.some(item => item.id === row.id) ? current.rows.map(item => item.id === row.id ? row : item) : [...current.rows, row];
  setJournal(key, {...current, rows});
}

// Choices this browser kept before the server had lists are added to each journal once.
const imported = new Set();
async function importBrowserList(journalId, kind, localKey, userKey) {
  const flag = `nexora_setup_options_imported:${userKey}:${journalId}:${kind}`;
  if (imported.has(flag)) return;
  imported.add(flag);
  let done = false;
  try { done = localStorage.getItem(flag) === '1'; } catch { /* Storage may be disabled. */ }
  const raw = readLocal(localKey);
  if (done || !raw) return;
  const rows = journals.get(String(journalId))?.rows ?? [];
  const server = SETUP_OPTIONS[kind].kind;
  const known = new Set(rows.filter(row => row.kind === server).map(row => row.value.toLowerCase()));
  let failed = false;
  for (const item of decode(raw, kind)) {
    if (known.has(item.value.toLowerCase())) continue;
    try {
      const {data} = await api.post(`/journals/${journalId}/options/`, {kind:server, value:item.value, label:item.label});
      known.add(item.value.toLowerCase());
      upsert(journalId, data);
    } catch (error) {
      // A name the journal already uses is skipped; anything else is tried again next time.
      if (error?.response?.status !== 400) failed = true;
    }
  }
  if (failed) { imported.delete(flag); return; }
  try { localStorage.setItem(flag, '1'); } catch { /* Storage may be disabled. */ }
}

export function useSetupOptions(kind, journalId) {
  const auth = useAuth();
  const userKey = auth?.user?.id ?? auth?.user?.email ?? 'browser';
  const localKey = `nexora_setup_options:${userKey}:${kind}`;
  const config = SETUP_OPTIONS[kind];
  const remote = journalId != null && /^\d+$/.test(String(journalId));
  const raw = useSyncExternalStore(subscribe, () => readLocal(localKey), () => null);
  const entry = useSyncExternalStore(subscribe, () => remote ? journals.get(String(journalId)) : undefined, () => undefined);
  useEffect(() => { if (remote && !serverMissing && !journals.has(String(journalId))) load(journalId); }, [remote, journalId]);
  const ready = remote && entry?.status === 'ready';
  useEffect(() => { if (ready) importBrowserList(journalId, kind, localKey, userKey); }, [ready, journalId, kind, localKey, userKey]);

  const rows = useMemo(() => ready ? entry.rows.filter(row => row.kind === config.kind) : [], [ready, entry, config.kind]);
  const options = useMemo(() => {
    if (!ready) return decode(raw, kind);
    return rows.filter(row => !row.is_archived).sort((a, b) => a.position - b.position || a.id - b.id).map(row => ({value:row.value, label:row.label}));
  }, [ready, rows, raw, kind]);
  // Every choice, archived ones too, so an old trade still shows its name.
  const allOptions = useMemo(() => ready ? rows.map(row => ({value:row.value, label:row.label, archived:row.is_archived})) : options, [ready, rows, options]);
  const archived = useMemo(() => allOptions.filter(option => option.archived).map(({value, label}) => ({value, label})), [allOptions]);

  const changeLocal = useCallback(transform => {
    const next = JSON.stringify(transform(decode(readLocal(localKey), kind)));
    memory.set(localKey,next); try { localStorage.setItem(localKey,next); } catch { /* Keep usable without storage. */ }
    notify();
  },[localKey,kind]);

  async function call(request) {
    try { const {data} = await request(); upsert(journalId, data); return data; }
    catch (error) { throw new Error(errorText(error), {cause:error}); }
  }
  const find = value => rows.find(row => row.value === value);

  if (!ready) return { options, allOptions, archived, shared:false, add: value => changeLocal(current => {
    checkLabel(kind, value.label);
    if (current.some(item => [item.value,item.label].some(label => label.toLowerCase() === value.label.toLowerCase()))) throw new Error('This option already exists.');
    if (current.length >= 100) throw new Error('Use up to 100 options.');
    return [...current,value];
  }), update: (oldValue, label) => changeLocal(current => {
    checkLabel(kind, label);
    if (current.some(item => item.value !== oldValue && [item.value,item.label].some(value => value.toLowerCase() === label.toLowerCase()))) throw new Error('This option already exists.');
    return current.map(item => item.value === oldValue ? {value:label,label} : item);
  }), remove: value => changeLocal(current => current.filter(item => item.value !== value)), reset: () => changeLocal(() => config.defaults) };

  return {
    options, allOptions, archived, shared:true,
    restore: async value => { const row = find(value); if (row) await call(() => api.patch(`/journals/${journalId}/options/${row.id}/`, {is_archived:false})); },
    // Returns the stored value, which differs from the name when an old choice is restored.
    add: async value => { checkLabel(kind, value.label); const row = await call(() => api.post(`/journals/${journalId}/options/`, {kind:config.kind, value:value.value || value.label, label:value.label})); return row.value; },
    // A rename keeps the stored value, so the picker keeps the trade's value as it is.
    update: async (oldValue, label) => { checkLabel(kind, label); const row = find(oldValue); if (!row) throw new Error('This option no longer exists.'); await call(() => api.patch(`/journals/${journalId}/options/${row.id}/`, {label:label.trim()})); return oldValue; },
    remove: async value => { const row = find(value); if (row) await call(() => api.patch(`/journals/${journalId}/options/${row.id}/`, {is_archived:true})); },
    reset: async () => {
      const defaults = new Set(config.defaults.map(item => item.value.toLowerCase()));
      for (const row of rows) if (!row.is_archived && !defaults.has(row.value.toLowerCase())) await call(() => api.patch(`/journals/${journalId}/options/${row.id}/`, {is_archived:true}));
      for (const item of config.defaults) {
        const row = rows.find(candidate => candidate.value.toLowerCase() === item.value.toLowerCase());
        if (!row) await call(() => api.post(`/journals/${journalId}/options/`, {kind:config.kind, value:item.value, label:item.label}));
        else if (row.is_archived || row.label !== item.label) await call(() => api.patch(`/journals/${journalId}/options/${row.id}/`, {label:item.label, is_archived:false}));
      }
    },
  };
}
