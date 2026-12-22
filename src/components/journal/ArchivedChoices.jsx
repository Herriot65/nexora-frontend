import { useState } from 'react';
import { Archive, RotateCcw } from 'lucide-react';
import { translate as t } from '@/i18n/language';
import { useLanguage } from '@/i18n/useLanguage';

// Removed choices that past trades still use. They stay on those trades; Restore puts one back
// in the form, under its same identity, so its old trades join it again.
export default function ArchivedChoices({ items = [], onRestore, translateOptions = false }) {
  useLanguage();
  const [busy, setBusy] = useState(null), [error, setError] = useState('');
  if (!items.length || !onRestore) return null;
  async function restore(value) {
    setBusy(value); setError('');
    try { await onRestore(value); }
    catch (err) { setError(err?.message || 'Unable to restore this choice.'); }
    finally { setBusy(null); }
  }
  return <section aria-label={t('Archived choices')} className="space-y-2 border-t border-hairline pt-3">
    <div className="flex items-center gap-2">
      <Archive className="size-3.5 text-ink-muted" aria-hidden="true" />
      <p className="text-xs font-medium text-zinc-400">{t('Archived')}</p>
      <span className="rounded-full bg-surface-raised px-1.5 text-[10px] tabular-nums text-ink-muted">{items.length}</span>
    </div>
    <p className="text-[11px] leading-4 text-ink-muted">{t('Hidden from the form. Past trades keep them.')}</p>
    <ul className="max-h-48 space-y-1 overflow-y-auto">
      {items.map(item => <li key={item.value} className="flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 hover:bg-surface-raised">
        <span className="min-w-0 truncate text-[13px] text-ink-secondary line-through decoration-zinc-600/60">{translateOptions ? t(item.label) : item.label}</span>
        <button type="button" disabled={busy !== null} onClick={() => restore(item.value)}
          aria-label={t('Restore {option}', { option: translateOptions ? t(item.label) : item.label })}
          className="flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-40">
          <RotateCcw className="size-3" aria-hidden="true" />{t(busy === item.value ? 'Restoring…' : 'Restore')}
        </button>
      </li>)}
    </ul>
    {error && <p role="alert" className="text-[11px] text-loss">{t(error)}</p>}
  </section>;
}
