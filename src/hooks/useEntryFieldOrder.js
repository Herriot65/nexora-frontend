import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { JournalContext } from '@/journals/JournalContext';
import { useDropdownOrder } from './useDropdownOrder';
import { cleanFieldOrder } from '@/lib/tradeCustomFields';

// The entry form's field order, saved to the account per journal so it follows the
// trader across devices. The browser copy stays as the fallback for older backends,
// which ignore the order update and return no saved order.
export function useEntryFieldOrder() {
  const auth = useAuth(), journal = useContext(JournalContext);
  const { order: localOrder, saveOrder: saveLocal } = useDropdownOrder('__trade_fields__');
  const journalId = Number(journal?.activeJournal?.id);
  const accountJournal = Number.isInteger(journalId) && journalId > 0 && !!auth?.updatePreferences;
  const config = auth?.user?.entry_configuration;
  const saved = accountJournal ? cleanFieldOrder(config?.orders?.[String(journalId)] ?? config?.default_order) : [];
  const [pending, setPending] = useState(null);
  const order = pending?.journalId === journalId ? pending.values : saved.length ? saved : localOrder;
  const upload = useCallback(values => {
    if (!accountJournal) return;
    auth.updatePreferences({ entry_order_update: { journal_id: journalId, order: cleanFieldOrder(values) } }).catch(() => {
      /* The browser copy keeps the order on this device. */
    });
  }, [accountJournal, auth, journalId]);
  const saveOrder = useCallback(values => {
    setPending({ journalId, values });
    saveLocal(values);
    upload(values);
  }, [journalId, saveLocal, upload]);
  // Carry an order arranged before account storage existed up to the account, once.
  const uploaded = useRef(new Set());
  const hasSaved = saved.length > 0;
  useEffect(() => {
    if (!accountJournal || hasSaved || !localOrder.length || uploaded.current.has(journalId)) return;
    uploaded.current.add(journalId);
    upload(localOrder);
  }, [accountJournal, hasSaved, journalId, localOrder, upload]);
  return { order, saveOrder };
}
