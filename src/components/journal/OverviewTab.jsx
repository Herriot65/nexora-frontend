import { useCallback, useMemo, useState } from 'react';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { chartTheme } from '@/components/charts/chartTheme';
import { translate as t } from '@/i18n/language';
import { useLanguage } from '@/i18n/useLanguage';
import { useJournalAnalytics } from '@/hooks/useJournalAnalytics';
import { assetSymbol, breakEvenThresholdR, effectiveStatus, formatDateLabel, formatValue, tradeAmount } from '@/lib/analytics';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import SelectField from '@/components/ui/select-field';
import KpiRow from '@/components/analytics/KpiRow';
import EquitySection from '@/components/analytics/EquitySection';
import AnalyticsCard, { CardHeading, SegmentedControl } from '@/components/analytics/AnalyticsCard';
import TradeDetailPanel from './TradeDetailPanel';
import AssetLabel from './AssetLabel';
import { useEntryFieldPreferences } from '@/hooks/useEntryFieldPreferences';
import { useTradeCustomFields } from '@/hooks/useTradeCustomFields';
import { useOptionAppearance } from '@/hooks/useOptionAppearance';
import { useAsyncQuery } from '@/hooks/useAsyncQuery';
import { fetchTrade } from '@/api/trades.api';
import { findRoleField, optionLabel, sideFieldDirection, sideRole } from '@/lib/tradeCustomFields';
import '@/components/analytics/analytics.css';
import JournalBreakdownCard from '@/components/global/JournalBreakdownCard';
export default function OverviewTab({
  journal,
  jLoading,
  onNavigate,
  syntheticEnabled
}) {
  useLanguage();
  const journalId=journal?.id;
  const entryFields=useEntryFieldPreferences(journalId);
  const combined=!!journal?.combined;
  // The combined view has no single journal to read custom fields from.
  const definitions=useTradeCustomFields(combined?null:journal?.id);
  const {metadata:sideAppearance}=useOptionAppearance('trade-side');
  const {metadata:statusAppearance}=useOptionAppearance('trade-status');
  const [range, setRange] = useState('ALL');
  const [unit, setUnit] = useState('R');
  const [selectedTrade, setSelectedTrade] = useState(null);
  const {
    analytics,
    unitOptions,
    loading,
    error,
    refetch,
    hasData,
    filteredTrades,
    currencyTotals
  } = useJournalAnalytics({
    journal,
    range,
    unit
  });
  const summary = analytics.summary;
  const statusSegments = [
    { tone: 'win', count: summary.wins, color: chartTheme.win },
    { tone: 'loss', count: summary.losses, color: chartTheme.lose },
    { tone: 'neutral', count: summary.breakEven, color: chartTheme.even },
    { tone: 'closed', count: summary.closedWithoutResult, color: chartTheme.even },
    { tone: 'open', count: summary.openPositions, color: chartTheme.open },
  ].filter(segment => segment.count > 0);
  const statusRows = [
    { label: t('Open positions'), count: summary.openPositions, color: chartTheme.open },
    { label: t('Winning trades'), count: summary.wins, color: chartTheme.win },
    { label: t('Losing trades'), count: summary.losses, color: chartTheme.lose },
    { label: t('Break-even trades'), count: summary.breakEven, color: chartTheme.even },
    ...(summary.closedWithoutResult ? [{ label: t('Closed without PnL'), count: summary.closedWithoutResult, color: chartTheme.even }] : []),
  ];
  const recentTrades = useMemo(() => [...filteredTrades]
    .sort((a,b) => Date.parse(b.entry_datetime) - Date.parse(a.entry_datetime) || Number(b.id) - Number(a.id))
    .slice(0,5)
    .map(trade => {
      const status = effectiveStatus(trade,breakEvenThresholdR(journal));
      return {...trade, assetLabel:assetSymbol(trade.asset), sideLabel:String(trade.side ?? '').toUpperCase(), date:trade.entry_datetime, status,
        statusTone: status === 'WIN' ? 'gain' : status === 'LOSS' ? 'loss' : status === 'OPEN' ? 'open' : 'neutral',
        value:trade.pnl_r == null || status === 'OPEN' ? null : tradeAmount(trade,analytics.unit,Number(journal?.startingCapital ?? journal?.starting_capital ?? 0))};
    }),
    [filteredTrades,analytics.unit,journal]);
  const recentIds=recentTrades.map(trade=>trade.id).join(',');
  const fetchRecentLabels=useCallback(async()=>{
    const rows=await Promise.all(recentIds.split(',').filter(Boolean).map(id=>fetchTrade(journalId,id)));
    return Object.fromEntries(rows.filter(row=>row?.id!=null).map(row=>[String(row.id),row.custom_fields??{}]));
  },[journalId,recentIds]);
  const recentLabels=useAsyncQuery(fetchRecentLabels,[journalId,recentIds],{enabled:!!journal?.id&&!!recentIds&&definitions.fields.some(sideFieldDirection)});
  const sideLabel=trade=>{
    const definition=findRoleField(definitions.fields,sideRole(trade.side));
    const value=(definition&&optionLabel(definition,(recentLabels.data?.[String(trade.id)]??trade.custom_fields)?.[String(definition.id)]))||trade.side;
    return sideAppearance[String(value)]?.label||value||t('Empty');
  };
  const statusLabel=trade=>statusAppearance[trade.status]?.label||(trade.status==='UNKNOWN'?t('Closed'):trade.status);
  // Without trades, wait for the journals too: a new account gets the welcome screen instead.
  if (loading || (jLoading && !hasData)) return <div aria-busy="true" aria-label={t('Loading overview')} className="space-y-6"><div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map(key => <Skeleton key={key} className="h-36 rounded-xl" />)}</div><Skeleton className="h-96 rounded-xl" /></div>;
  if (error) return <div role="alert" className="nx-surface p-8"><p className="text-sm">{t('Failed to load analytics')}</p><p className="mt-2 text-sm text-muted-foreground">{error}</p><Button className="mt-4" variant="outline" onClick={refetch}>{t('Retry')}</Button></div>;
  return <div className="analytics-page space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">{t(combined ? 'All your active journals at a glance, in R.' : 'Your journal at a glance.')}</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-40"><SelectField label={t('Dashboard date range')} allowClear={false} value={range} onValueChange={setRange} options={[{
            value: 'ALL',
            label: t('All time')
          }, {
            value: 'YTD',
            label: t('Year to date')
          }, {
            value: '3M',
            label: t('Last 3 months')
          }, {
            value: '12M',
            label: t('Last 12 months')
          }]} /></div>
        <SegmentedControl label={t('Dashboard display unit')} value={analytics.unit} options={unitOptions} onChange={setUnit} />
      </div>
    </div>
    {syntheticEnabled && <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">{t('Sample data is enabled')}</p>}
    {combined && currencyTotals.length > 0 && <p data-combined-note className="-mt-2 text-[12px] leading-5 text-ink-muted">
      {t("Each trade keeps its own journal's break-even rule. Percentages stay per journal because account sizes differ.")}
      {currencyTotals.length > 1 && <> {t("Money by currency:")} {currencyTotals.map(row => `${row.currency} ${row.total >= 0 ? "+" : "\u2212"}${Math.abs(row.total).toFixed(2)}`).join(" \u00b7 ")}</>}
    </p>}
    {!hasData || !filteredTrades.length ? <div className="nx-surface px-6 py-16 text-center"><BarChart3 aria-hidden="true" className="mx-auto size-7 text-muted-foreground" /><h2 className="mt-4 text-lg font-medium">{t(hasData ? 'No trades in this range' : 'No data yet')}</h2><p className="mt-2 text-sm text-muted-foreground">{t(hasData ? 'Try a longer date range or clear the active filters.' : 'Log your trades to start reviewing your performance.')}</p><Button className="mt-5" variant="outline" onClick={() => hasData ? setRange('ALL') : onNavigate('trades')}>{t(hasData ? 'All time' : 'Open journal')}<ArrowRight className="size-4" /></Button></div> : <>
      <KpiRow summary={summary} unit={analytics.unit} summaryOnly overview />
      <div className="nx-overview-grid grid items-start gap-6">
        {summary.closedCount > 0 ? <EquitySection analytics={analytics} compact equityOnly /> : <AnalyticsCard><div className="px-6 py-16 text-center"><h2 className="text-sm font-medium">{t('No closed trades yet')}</h2><p className="mt-2 text-sm text-muted-foreground">{t('Close a trade to see your equity curve. Open trades appear in recent activity below.')}</p></div></AnalyticsCard>}
        <AnalyticsCard>
          <CardHeading title={t('Trade status')} detail={t('In the selected period')} />
          <div className="nx-status-distribution mx-6 mt-[22px] flex h-[7px] gap-1 overflow-hidden rounded-[3px]" role="img" aria-label={t('Trade status distribution: {open} open, {wins} winning, {losses} losing, {breakEven} break-even', { open: summary.openPositions, wins: summary.wins, losses: summary.losses, breakEven: summary.breakEven })}>
            {statusSegments.map(segment => <span key={segment.tone} data-tone={segment.tone} className="min-w-0 rounded-sm" style={{ flexGrow: segment.count, flexBasis: 0, backgroundColor: segment.color }} />)}
          </div>
          <dl className="divide-y divide-border px-5 pb-3 pt-3">
            {statusRows.map(({ label, count, color }) => <div key={label} className="flex items-center justify-between gap-4 py-4 text-xs"><dt className="flex items-center gap-[10px] text-muted-foreground"><span aria-hidden="true" className="size-[5px] shrink-0 rounded-full" style={{ backgroundColor: color }} />{label}</dt><dd className="font-medium tabular-nums">{count}</dd></div>)}
          </dl>
          <div className="border-t border-border p-4"><Button className="w-full" variant="ghost" onClick={() => onNavigate('analytics')}>{t('Explore analytics')}<ArrowRight className="size-4" /></Button></div>
        </AnalyticsCard>
      </div>
      {combined && <JournalBreakdownCard trades={filteredTrades} />}
      <AnalyticsCard>
        <CardHeading title={t('Recent trades')} action={<Button variant="ghost" size="sm" onClick={() => onNavigate('trades')}>{t('View trades')}<ArrowRight className="size-4" /></Button>} />
        {combined && <ul className="mt-3 divide-y divide-border border-t border-border sm:hidden" aria-label={t('Recent trades in the selected period')}>{recentTrades.map(trade => <li key={trade.id}>
          <button type="button" className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-secondary/40 focus-visible:bg-secondary/40 focus-visible:outline-none" aria-label={t('Review trade {id}', {id: trade.id})} onClick={() => setSelectedTrade(trade)}>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-medium text-ink"><AssetLabel asset={trade.asset} /><span className="text-[11px] font-normal text-ink-muted">{sideLabel(trade)}</span></span>
              <span className="mt-0.5 block truncate text-[11px] text-ink-muted">{trade.journal?.name ?? '\u2014'} · {formatDateLabel(trade.date)}</span>
            </span>
            <span className={`shrink-0 text-sm font-medium tabular-nums ${trade.value > 0 ? 'text-profit' : trade.value < 0 ? 'text-loss' : 'text-muted-foreground'}`}>{trade.status === 'OPEN' ? statusLabel(trade) : formatValue(trade.value, analytics.unit)}</span>
          </button>
        </li>)}</ul>}
        <div className={`mt-4 overflow-x-auto ${combined ? 'hidden sm:block' : ''}`}>
          <table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">{t('Recent trades in the selected period')}</caption>
            <thead className="border-y border-border text-xs text-muted-foreground"><tr>{[t('Date'), ...(combined ? [t('Journal')] : []), entryFields.label('asset',t('Asset')), entryFields.label('side',t('Side')), entryFields.label('status',t('Status')), t('Net result')].map(label => <th scope="col" key={label} className="whitespace-nowrap px-5 py-3 font-medium">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{recentTrades.map(trade => <tr key={trade.id} className="hover:bg-secondary/40"><td className="whitespace-nowrap px-5 py-4 text-muted-foreground">{formatDateLabel(trade.date)}</td>{combined && <td className="max-w-[160px] truncate px-5 py-4 text-muted-foreground">{trade.journal?.name ?? '\u2014'}</td>}<td className="px-5 py-4"><button type="button" className="rounded font-medium hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={t('Review trade {id}', {
                    id: trade.id
                  })} onClick={() => setSelectedTrade(trade)}><AssetLabel asset={trade.asset} /></button></td><td className="px-5 py-4 text-muted-foreground">{sideLabel(trade)}</td><td className="px-5 py-4"><span className="inline-flex items-center gap-1.5 rounded-[5px] px-2 py-[3px] text-[10px]" data-status={trade.status} style={{ color: `var(--${trade.statusTone})`, backgroundColor: `color-mix(in srgb, var(--${trade.statusTone}) 8%, transparent)` }}><span aria-hidden="true" className="size-1 rounded-full" style={{ backgroundColor: 'currentColor' }} />{statusLabel(trade)}</span></td><td className={`whitespace-nowrap px-5 py-4 font-medium tabular-nums ${trade.value > 0 ? 'text-profit' : trade.value < 0 ? 'text-loss' : 'text-muted-foreground'}`}>{formatValue(trade.value, analytics.unit)}</td></tr>)}</tbody>
          </table>
        </div>
      </AnalyticsCard>
    </>}
    <TradeDetailPanel trade={selectedTrade ? {
      ...selectedTrade,
      _derivedStatus: selectedTrade.status
    } : null} open={!!selectedTrade} onClose={() => setSelectedTrade(null)} />
  </div>;
}
