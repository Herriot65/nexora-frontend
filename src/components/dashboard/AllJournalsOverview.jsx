import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {BarChart3} from 'lucide-react';
import {useAllJournalAnalytics} from '@/hooks/useAllJournalAnalytics';
import {translate as t} from '@/i18n/language';
import {useLanguage} from '@/i18n/useLanguage';
import {assetSymbol, formatDateLabel, formatValue} from '@/lib/analytics';
import KpiRow from '@/components/analytics/KpiRow';
import EquitySection from '@/components/analytics/EquitySection';
import AnalyticsCard, {CardHeading} from '@/components/analytics/AnalyticsCard';
import SelectField from '@/components/ui/select-field';
import {Button} from '@/components/ui/button';
import {Skeleton} from '@/components/ui/skeleton';
import '@/components/analytics/analytics.css';

export default function AllJournalsOverview({journalCount}) {
 useLanguage();
 const [range,setRange]=useState('ALL');
 const {analytics,trades,loading,error,refetch}=useAllJournalAnalytics(range);
 const recent=useMemo(()=>[...trades].sort((a,b)=>Date.parse(b.entry_datetime)-Date.parse(a.entry_datetime)||Number(b.id)-Number(a.id)).slice(0,5),[trades]);
 const summary=analytics.summary;
 if(loading)return <div aria-busy="true" aria-label={t('Loading combined performance')} className="space-y-6"><div className="grid grid-cols-2 gap-4">{[0,1,2,3].map(key=><Skeleton key={key} className="h-36 rounded-xl"/>)}</div><Skeleton className="h-80 rounded-xl"/></div>;
 if(error)return <div role="alert" className="nx-surface p-6"><p>{t('Unable to load combined performance.')}</p><p className="mt-2 text-sm text-muted-foreground">{error}</p><Button variant="outline" className="mt-4" onClick={refetch}>{t('Retry')}</Button></div>;
 return <div className="analytics-page space-y-6" data-all-journals-overview>
  <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{t('Combined performance from {count} journals · R multiples',{count:journalCount})}</p><div className="w-40"><SelectField label={t('Overview date range')} value={range} onValueChange={setRange} allowClear={false} options={[{value:'ALL',label:t('All time')},{value:'YTD',label:t('Year to date')},{value:'3M',label:t('Last 3 months')},{value:'12M',label:t('Last 12 months')}]}/></div></div>
  <KpiRow summary={summary} unit="R" overview/>
  {!trades.length?<div className="nx-surface px-6 py-14 text-center"><BarChart3 className="mx-auto size-7 text-muted-foreground" aria-hidden="true"/><h2 className="mt-4 text-lg font-medium">{t('No trades in this range')}</h2><p className="mt-2 text-sm text-muted-foreground">{t('Choose a journal to record trades, or try a longer date range.')}</p></div>:<>
   <div className="nx-overview-grid grid items-start gap-6">
    {summary.closedCount>0?<EquitySection analytics={analytics} compact equityOnly/>:<AnalyticsCard><div className="p-8 text-center text-sm text-muted-foreground">{t('No closed trades yet')}</div></AnalyticsCard>}
    <AnalyticsCard><CardHeading title={t('Trade status')} detail={t('Across all journals')}/><dl className="divide-y divide-border px-5 pb-3 pt-3">{[[t('Total trades'),trades.length],[t('Open positions'),trades.filter(trade=>trade.effective_status==='OPEN').length],[t('Winning trades'),summary.wins],[t('Losing trades'),summary.losses],[t('Break-even trades'),summary.breakEven]].map(([label,value])=><div key={label} className="flex items-center justify-between gap-4 py-4 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium tabular-nums" data-stat={label}>{value}</dd></div>)}</dl></AnalyticsCard>
   </div>
   <AnalyticsCard><CardHeading title={t('Recent trades')} detail={t('Across all journals')}/><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">{t('Recent trades across all journals')}</caption><thead className="border-y border-border text-xs text-muted-foreground"><tr>{['Date','Journal','Symbol','Result','Net result'].map(label=><th key={label} scope="col" className="whitespace-nowrap px-5 py-3 font-medium">{t(label)}</th>)}</tr></thead><tbody className="divide-y divide-border">{recent.map(trade=><tr key={`${trade.journalId}:${trade.id}`} className="hover:bg-secondary/40"><td className="whitespace-nowrap px-5 py-4 text-muted-foreground">{formatDateLabel(trade.entry_datetime)}</td><td className="px-5 py-4"><Link className="rounded font-medium hover:text-primary focus-visible:ring-2 focus-visible:ring-primary" to={`/journal/${trade.journalId}?tab=trades`}>{trade.journalName}</Link></td><td className="px-5 py-4">{assetSymbol(trade.asset)}</td><td className="px-5 py-4">{t(({OPEN:'Open',WIN:'Win',LOSS:'Loss',BE:'Break even'})[trade.effective_status])}</td><td className="whitespace-nowrap px-5 py-4 font-medium tabular-nums">{trade.effective_status==='OPEN'?'—':formatValue(trade.pnl_r,'R')}</td></tr>)}</tbody></table></div></AnalyticsCard>
  </>}
 </div>;
}
