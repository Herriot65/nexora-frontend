import { translate as t } from "@/i18n/language";
import { useMemo } from 'react';
import OptionCombobox from './OptionCombobox';
import { useTimeframeFavorites } from '@/hooks/useTimeframeFavorites';
import { useLanguage } from '@/i18n/useLanguage';
import { useSetupOptions } from '@/hooks/useSetupOptions';

export default function TimeframeField({ id, label, value, onValueChange, onBlur, ref, journalId }) {
  useLanguage();
  const { options, add, update, remove, archived, restore } = useSetupOptions("timeframes", journalId);
  const timeframes = useMemo(() => options.map(option => option.value), [options]);
  const { favorites, toggleFavorite } = useTimeframeFavorites(id, timeframes);
  function select(next) {
    onValueChange(next);
    onBlur?.();
  }
  return <div className="min-w-0 space-y-2">
    <OptionCombobox id={id} ref={ref} label={label} buttonRole="button" value={value} onChange={select} onBlur={onBlur}
      options={options} onCreate={next => add({value:next,label:next})} onUpdate={update} onDelete={remove} archived={archived} onRestore={restore}
      maxLength={10} uppercase placeholder={t("Select timeframe")} favorites={favorites} onToggleFavorite={toggleFavorite}/>
  </div>;
}
