import { useRef, useState } from 'react';
import { translate as t } from '@/i18n/language';
import { useLanguage } from '@/i18n/useLanguage';
import OptionCombobox from './OptionCombobox';
import { ROLE_FIELDS, archivedChoices, findRoleField, optionId, optionLabel } from '@/lib/tradeCustomFields';

const DEFAULT_OPTIONS = ['TP', 'SL', 'Manual Exit'];

// Reuse the journal's persisted dropdown definitions and per-trade custom values.
export default function TradeExitReason({journalId, customFields, values, onChange, onPendingChange}) {
  useLanguage();
  const [local, setLocal] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const request = useRef(null);
  const existing = findRoleField(customFields.fields, 'exit_reason');
  const definition = local?.journalId === journalId ? local.field : existing;
  const options = definition?.options ?? DEFAULT_OPTIONS;
  function remember(field) { setLocal({journalId,field}); return field; }
  async function ensureDefinition() {
    if (definition) return definition;
    if (request.current?.journalId === journalId) return request.current.promise;
    const promise = customFields.create({...ROLE_FIELDS.exit_reason,field_type:'select',options:DEFAULT_OPTIONS,role:'exit_reason'}).then(remember).catch(error => {request.current=null;throw error;});
    request.current={journalId,promise};
    return promise;
  }
  async function transact(action) {
    setBusy(true);onPendingChange(true);setError('');
    try {return await action();}
    finally {setBusy(false);onPendingChange(false);}
  }
  async function changeOptions(transform) {
    const field=await ensureDefinition(), next=transform(field.options);
    if(!next.length) throw new Error('Keep at least one exit reason option.');
    const updated=await customFields.updateOptions(field.id,next,field);
    return remember(updated);
  }
  // The trade stores the choice's ID; the picker works with labels.
  const stored = definition ? values?.[String(definition.id)] ?? '' : '';
  const shown = optionLabel(definition, stored) ?? '';
  async function select(value) {
    if (!value && !definition) return;
    try {await transact(async()=>{const field=await ensureDefinition();onChange(String(field.id),optionId(field,value));});}
    catch(error) {setError(error?.response?.data?.detail || error.message || 'Unable to save exit reason. Please try again.');}
  }
  return <>
    <OptionCombobox id="trade-exit-reason" label={t('Exit reason')} value={shown}
      placeholder="Empty" disabled={busy || customFields.loading || !!customFields.error}
      options={options} onChange={select}
      onCreate={value=>transact(()=>changeOptions(current=>[...current,value]))}
      onUpdate={(old,value)=>transact(async()=>{
        const field=await changeOptions(current=>current.map(option=>option===old?value:option));
        // A renamed choice keeps its ID; only a value still saved as text needs updating.
        if(stored===old)onChange(String(field.id),optionId(field,value));
      })}
      onDelete={value=>transact(async()=>{
        const field=await changeOptions(current=>current.filter(option=>option!==value));
        if(shown===value)onChange(String(field.id),'');
      })}
      onReorder={next=>transact(()=>changeOptions(()=>next))}
      archived={archivedChoices(definition)} onRestore={label=>transact(()=>changeOptions(current=>[...current,label]))}/>
    {error && <p role="alert" className="mt-1 text-xs text-red-400">{t(error)}</p>}
  </>;
}
