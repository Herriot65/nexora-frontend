import {useLanguage} from '@/i18n/useLanguage';
import {formatValue} from '@/lib/analytics';

export default function EquitySubtitle({totalR,maxDrawdownR}) {
  const {t}=useLanguage();
  return <span data-equity-summary className="tabular-nums">{t('Total R')}: {formatValue(totalR,'R')} · {t('Max drawdown')}: {formatValue(maxDrawdownR,'R')}</span>;
}
