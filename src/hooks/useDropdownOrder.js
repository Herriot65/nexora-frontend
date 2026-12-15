import { useCallback, useContext, useSyncExternalStore } from 'react';
import { useAuth } from '@/auth/useAuth';
import { JournalContext } from '@/journals/JournalContext';

const memory = new Map(), listeners = new Set();
const notify = () => listeners.forEach(listener => listener());
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
const read = key => { if (memory.has(key)) return memory.get(key); try { return localStorage.getItem(key); } catch { return null; } };
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key === null || event.key.startsWith('nexora_dropdown_order:')) {
    if (event.key === null) memory.clear(); else memory.delete(event.key);
    notify();
  }
});
export function useDropdownOrder(field) {
  const auth = useAuth(), journal = useContext(JournalContext);
  const key = `nexora_dropdown_order:${auth?.user?.id ?? auth?.user?.email ?? 'browser'}:${journal?.activeJournal?.id ?? 'global'}:${field}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  let order = [];
  try { const value = JSON.parse(raw); if (Array.isArray(value)) order = value.filter(item => typeof item === 'string'); } catch { /* Use catalog order. */ }
  const saveOrder = useCallback(values => {
    const next = JSON.stringify(values);
    memory.set(key, next);
    try { localStorage.setItem(key, next); } catch { /* Keep the order for this session. */ }
    notify();
  }, [key]);
  return { order, saveOrder };
}
