import {useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {useAuth} from '@/auth/useAuth';
import {useJournal} from '@/journals/useJournal';
import {useLanguage} from '@/i18n/useLanguage';
import {useGlobalJournalData} from '@/hooks/useGlobalJournalData';
import AppShell from '@/components/layout/AppShell';
import {Button} from '@/components/ui/button';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {KpiCard} from '@/components/analytics/KpiRow';
import AnalyticsCard, {CardHeading} from '@/components/analytics/AnalyticsCard';
import EquityCurveChart from '@/components/dashboard/EquityCurveChart';
import WinLossDonut from '@/components/hub/WinLossDonut';
import TradeTable from '@/components/journal/TradeTable';
import GlobalTradeEditor from './GlobalTradeEditor';
import {MT5ImportDialog} from '@/components/journal/MT5ImportDialog';
import {formatValue} from '@/lib/analytics';
import {getUserTimezone} from '@/lib/timezone';

export default function GlobalJournalView({section}) {
  const {t}=useLanguage();
  const [url,setUrl]=useSearchParams();
  const {user}=useAuth();
  const {journalTypeFilter}=useJournal();
  const unit=["R","Money","%"].includes(url.get("unit"))?url.get("unit"):"R";
  const params={journal:'all',journal_type:journalTypeFilter,tz:user?.timezone||getUserTimezone(),include_synthetic:url.get('include_synthetic')==='true'?'true':'false'};
  for(const key of ['start','end','status','search','page','period','ordering','asset','setup','side','session','trend_direction'])if(url.get(key))params[key]=url.get(key);
  function change(key,value){setUrl(current=>{const next=new URLSearchParams(current);value?next.set(key,value):next.delete(key);if(key!=='page')next.delete('page');return next;});}
  return <AppShell>
    <div className="nx-page-header"><div><h1 className="nx-page-title">{t({overview:'Dashboard',trades:'Trades',analytics:'Analytics'}[section])}</h1><p className="nx-subtitle">{t('All active journals')} · {t(journalTypeFilter==='all'?'All types':journalTypeFilter==='backtest'?'Backtesting':'Trading')}</p></div></div>
    <div className="nx-toolbar mb-5 flex flex-wrap gap-3">
      <label className="text-xs">{t('Journal type')}<select className="ml-2 rounded border border-border bg-background p-2" aria-label={t('Journal type')} value={journalTypeFilter} onChange={e=>change('journal_type',e.target.value)}><option value="trading">{t('Trading')}</option><option value="backtest">{t('Backtesting')}</option>{section==='trades'&&<option value="all">{t('All types')}</option>}</select></label>
      <label className="text-xs">{t('From')}<input className="ml-2 rounded border border-border bg-background p-2" type="date" value={url.get('start')??''} onChange={e=>change('start',e.target.value)}/></label>
      <label className="text-xs">{t('To')}<input className="ml-2 rounded border border-border bg-background p-2" type="date" value={url.get('end')??''} onChange={e=>change('end',e.target.value)}/></label>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={params.include_synthetic==='true'} onChange={e=>change('include_synthetic',e.target.checked?'true':'false')}/>{t('Include synthetic sample data')}</label>
      <label className="text-xs">{t('Search trades')}<input className="ml-2 rounded border border-border bg-background p-2" value={params.search??''} onChange={e=>change('search',e.target.value)}/></label>
      <label className="text-xs">{t('Status')}<select className="ml-2 rounded border border-border bg-background p-2" value={params.status??''} onChange={e=>change('status',e.target.value)}>{['','OPEN','WIN','LOSS','BE','UNKNOWN'].map(value=><option key={value} value={value}>{t(value||'All')}</option>)}</select></label>
    </div>
    <div className="mb-3 flex flex-wrap gap-2">{['asset','setup','side','session','trend_direction'].filter(key=>params[key]).map(key=><Button size="sm" variant="outline" key={key} onClick={()=>change(key,'')}>{t({asset:'Clear asset filter',setup:'Clear setup filter',side:'Clear side filter',session:'Clear session filter',trend_direction:'Clear trend filter'}[key])}</Button>)}</div>
    {params.include_synthetic==='true'&&<p role="status" className="mb-4 text-sm text-amber-500">{t('Synthetic sample data included')}</p>}
    <GlobalContent key={JSON.stringify([user?.id,section,params])} section={section} params={params} change={change} unit={unit}/>
  </AppShell>;
}
function GlobalContent({section,params,change,unit}) {
  const {t}=useLanguage();
  const {data,loading,error,refetch}=useGlobalJournalData(section,params);
  const context=useJournal();
  const [destination,setDestination]=useState(null),[editor,setEditor]=useState(null),[importJournal,setImportJournal]=useState(null);
  function complete(){setEditor(null);setImportJournal(null);context.refreshAnalytics();refetch();}
  if(error)return <p role="alert">{error}<Button variant="outline" onClick={refetch}>{t('Retry')}</Button></p>;
  if(!data)return <p role="status">{t('Loading…')}</p>;
  if(section==='trades')return <div className="space-y-4" aria-busy={loading}>
    <div className="nx-toolbar flex flex-wrap gap-3">
      <Button onClick={()=>setDestination('trade')}>{t('New Trade')}</Button><Button variant="outline" onClick={()=>setDestination('import')}>{t('Import MT5 Report')}</Button>
    </div>
    <p className="text-sm text-muted-foreground">{data.count} {t('trades')} · {t('Recorded R values; monetary values require the originating journal.')}</p>
    <TradeTable trades={data.results} journalId="all" showJournal displayUnit="R" sort={{field:params.ordering?.includes('pnl_r')?'r':params.ordering?.includes('asset')?'asset':'date',dir:params.ordering?.startsWith('-')||!params.ordering?'desc':'asc'}} onSort={field=>{const value={date:'entry_datetime',asset:'asset__symbol',r:'pnl_r'}[field];change('ordering',`${params.ordering===`-${value},-id`?'':'-'}${value},-id`);}} onRowClick={trade=>{const journal=context.journals.find(j=>j.id===trade.journal.id);if(journal)setEditor({journal,trade});}}/>
    {!data.results.length&&<p>{t('No trades match your filters')}</p>}
    <div className="flex items-center justify-between"><Button disabled={!data.previous} variant="outline" onClick={()=>change('page',String(Number(params.page??1)-1))}>{t('Previous')}</Button><span>{t('Page')} {params.page??1}</span><Button disabled={!data.next} variant="outline" onClick={()=>change('page',String(Number(params.page??1)+1))}>{t('Next')}</Button></div>
    <Dialog open={destination!==null} onOpenChange={open=>!open&&setDestination(null)}><DialogContent><DialogHeader><DialogTitle>{t('Choose destination journal')}</DialogTitle><DialogDescription>{t('Select the journal whose configuration and fields will be used.')}</DialogDescription></DialogHeader><div className="max-h-[60vh] space-y-2 overflow-y-auto">{context.activeJournals.map(journal=><Button key={journal.id} className="w-full justify-start" variant="outline" onClick={()=>{destination==='trade'?setEditor({journal,trade:null}):setImportJournal(journal);setDestination(null);}}>{journal.name} · {t(journal.journalType==='backtest'?'Backtesting':'Trading')}</Button>)}</div></DialogContent></Dialog>
    {editor&&<GlobalTradeEditor {...editor} onClose={complete}/>}
    {importJournal&&<MT5ImportDialog open journal={importJournal} onClose={()=>setImportJournal(null)} onSuccess={()=>{context.refreshAnalytics();refetch();}}/>}
  </div>;
  const m=data.metrics;
  const shown=(value,suffix='')=>value==null?'—':`${Number(value).toFixed(2)}${suffix}`;
  return <div className="space-y-5" aria-busy={loading}>
    <p className="text-sm text-muted-foreground">{m.total_trades} {t('Total trades')} · {m.open_count} {t('Open')} · {m.closed_count} {t('Closed trades')} · {m.r_eligible_count} {t('Eligible realized R trades')} · {m.missing_r_count} {t('Closed trades missing R')}</p>
    <div role="group" aria-label={t('Display units')} className="flex flex-wrap gap-2">{['R','Money','%'].map(value=><Button key={value} variant={unit===value?'default':'outline'} onClick={()=>change('unit',value)}>{t(value)}</Button>)}</div>
    {unit==='%'?<p className="nx-surface p-5">{t('Global percentage returns are unavailable: a valid capital and cash-flow methodology is required.')}</p>:unit==='Money'?null:<>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <KpiCard label="Total realized R" value={formatValue(m.total_r,'R')} detail="Eligible realized R trades"/>
        <KpiCard outcomes={{wins:m.wins,losses:m.losses,breakEven:m.break_even}} label="Win rate" value={shown(m.win_rate,'%')} detail="Eligible wins, losses and break-even"/>
        <KpiCard label="Average R / Expectancy" value={formatValue(m.average_r,'R')} detail="Per eligible realized R trade"/>
        <KpiCard label="Profit factor (R)" value={shown(m.profit_factor_r)} detail="Positive R ÷ absolute negative R"/>
        <KpiCard label="Normalized R drawdown" value={formatValue(data.normalized_max_drawdown_r,'R')} detail="Not financial account drawdown"/>
        <KpiCard label="Eligible sample size" value={String(m.r_eligible_count)} detail="Closed trades with recorded R"/>
      </div>
      <p className="text-sm text-muted-foreground">{t('Wins')} {m.wins} · {t('Losses')} {m.losses} · {t('Break Even')} {m.break_even}</p>
      <label className="text-sm">{t('Performance period')}<select className="ml-2 rounded border border-border bg-background p-2" value={params.period??'monthly'} onChange={e=>change('period',e.target.value)}>{['daily','monthly','yearly'].map(p=><option key={p} value={p}>{t(p)}</option>)}</select></label>
      <EquityCurveChart normalized summaryR={{totalR:m.total_r,maxDrawdownR:data.normalized_max_drawdown_r}} series={data.series.map(p=>({date:p.date.slice(0,10),equity_r:p.cumulative_r}))}/>
      {data.series_truncated&&<p role="status">{t('Series truncated; use a narrower date range.')}</p>}
      <p className="text-xs text-muted-foreground">{t('Normalized realized R ordered by exit time then trade ID. This is not account equity or financial drawdown.')} {t('Date filters select entry dates; the series and time breakdowns use closing dates.')}</p>
    </>}
    <Money rows={data.currencies}/>
    {data.currencies_truncated&&<p>{t('Results truncated; narrow your filters.')}</p>}
    <Breakdown title="Performance by journal" group={data.by_journal} name={row=>row.journal__name}/>
    {section==='analytics'&&<>
      <AnalyticsCard><div className="p-5">{m.r_eligible_count?<WinLossDonut wins={m.wins} losses={m.losses} breakEven={m.break_even}/>:<p>{t('Win/loss distribution unavailable: no eligible outcomes.')}</p>}</div></AnalyticsCard>
      <Breakdown title="Performance by asset and journal" group={data.by_asset} name={row=>`${row.journal__name} · ${row.asset__symbol}`}/>
      <Breakdown title="Monthly realized performance" group={data.monthly} name={row=>row.month.slice(0,7)}/>
      <Breakdown title="Yearly realized performance" group={data.yearly} name={row=>row.year.slice(0,4)}/>
      <Breakdown title="Performance by closing day" translateName group={data.by_day} name={row=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][row.day-1]}/>
      <Breakdown title="Performance by closing hour" group={data.by_hour} name={row=>`${row.hour}:00 (${params.tz})`}/>
      <p className="nx-surface p-4 text-sm">{t('Cross-journal setup comparison is unavailable: setup meanings and IDs belong to individual journals.')}</p>
    </>}
  </div>;
}
function Money({rows}) {
  const {t}=useLanguage();
  return <AnalyticsCard><CardHeading title="Monetary P&L by currency" detail="Currencies are never combined"/><div className="space-y-2 p-5">{!rows.length?<p>{t('No closed monetary data')}</p>:rows.map(row=><p key={row.currency}>{row.currency}: {row.pnl==null?'—':Number(row.pnl).toFixed(2)} · {row.eligible_count} {t('eligible')} · {row.missing_count} {t('missing')}</p>)}</div></AnalyticsCard>;
}
function Breakdown({title,group,name,translateName=false}) {
  const {t}=useLanguage();
  return <AnalyticsCard><CardHeading title={title}/><div className="overflow-x-auto p-5"><table className="w-full text-left text-sm"><thead><tr><th>{t('Group')}</th><th>{t('Trades')}</th><th>{t('Eligible R')}</th><th>{t('Total realized R')}</th></tr></thead><tbody>{group.rows.map((row,i)=><tr key={i} className="border-t border-border"><td className="py-3 pr-3">{translateName?t(name(row)):name(row)}</td><td>{row.trade_count}</td><td>{row.eligible_count}</td><td>{formatValue(row.total_r,'R')}</td></tr>)}</tbody></table>{group.truncated&&<p>{t('Results truncated; narrow your filters.')}</p>}</div></AnalyticsCard>;
}
