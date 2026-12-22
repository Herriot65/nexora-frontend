import {useCallback, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {FlaskConical, Plus, X} from 'lucide-react';
import {useAuth} from '@/auth/useAuth';
import {useJournal} from '@/journals/useJournal';
import {useLanguage} from '@/i18n/useLanguage';
import {useGlobalJournalData} from '@/hooks/useGlobalJournalData';
import AppShell from '@/components/layout/AppShell';
import {Button} from '@/components/ui/button';
import DatePicker from '@/components/ui/date-picker';
import SelectField from '@/components/ui/select-field';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {SegmentedControl} from '@/components/analytics/AnalyticsCard';
import TradeTable from '@/components/journal/TradeTable';
import TradeSearchInput from '@/components/journal/TradeSearchInput';
import {TableSkeleton, EmptyTrades} from '@/components/journal/TradesTab';
import GlobalTradeEditor from './GlobalTradeEditor';
import {getUserTimezone} from '@/lib/timezone';
import '@/components/journal/trades-toolbar.css';

const PAGE_SIZE = 20;
const TYPES = [{value:'trading',label:'Trading'},{value:'backtest',label:'Backtesting'},{value:'all',label:'All types'}];
const STATUS_FILTERS = [{value:'',label:'All'},{value:'OPEN',label:'Open'},{value:'WIN',label:'Wins'},{value:'LOSS',label:'Losses'},{value:'BE',label:'Break Even'}];
const DRILL_FILTERS = {asset:'Clear asset filter',setup:'Clear setup filter',side:'Clear side filter',session:'Clear session filter',trend_direction:'Clear trend filter'};
const SORT_FIELDS = {date:'entry_datetime',asset:'asset__symbol',r:'pnl_r'};

// Trades from every active journal, in R. Each trade still opens in its own journal's editor.
export default function GlobalJournalView() {
  const {t}=useLanguage();
  const [url,setUrl]=useSearchParams();
  const {user}=useAuth();
  const {journalTypeFilter}=useJournal();
  const [destination,setDestination]=useState(false);
  const params={journal:'all',journal_type:journalTypeFilter,tz:user?.timezone||getUserTimezone(),include_synthetic:url.get('include_synthetic')==='true'?'true':'false'};
  for(const key of ['start','end','status','search','page','ordering',...Object.keys(DRILL_FILTERS)])if(url.get(key))params[key]=url.get(key);
  const change=useCallback((key,value)=>setUrl(current=>{
    if((current.get(key)??'')===(value??''))return current;
    const next=new URLSearchParams(current);value?next.set(key,value):next.delete(key);if(key!=='page')next.delete('page');return next;
  }),[setUrl]);
  const onSearch=useCallback(value=>change('search',value),[change]);
  const synthetic=params.include_synthetic==='true';
  const drills=Object.keys(DRILL_FILTERS).filter(key=>params[key]);
  return <AppShell>
    <div className="nx-page-header">
      <div><h1 className="nx-page-title">{t('Trades')}</h1><p className="nx-subtitle">{t('All active journals')} · {t('Results in R')}</p></div>
      <SegmentedControl label={t('Journal type')} options={TYPES.map(type=>({...type,label:t(type.label)}))} value={journalTypeFilter} onChange={value=>change('journal_type',value)}/>
    </div>
    <div className="space-y-4">
      <div className="nx-toolbar trades-toolbar">
        <TradeSearchInput onSearch={onSearch} initialValue={params.search??''} label="Search trades" placeholder="Search asset or notes..."/>
        <div className="min-[640px]:hidden">
          <SelectField label={t('Trade status')} value={params.status||'ALL'} allowClear={false} translateOptions
            options={STATUS_FILTERS.map(filter=>({value:filter.value||'ALL',label:filter.value?filter.label:'All statuses'}))}
            onValueChange={status=>change('status',status==='ALL'?'':status)}/>
        </div>
        <div className="hidden flex-wrap items-center gap-1.5 min-[640px]:flex" role="group" aria-label={t('Trade status')}>
          {STATUS_FILTERS.map(filter=><button key={filter.value} type="button" aria-pressed={(params.status??'')===filter.value} onClick={()=>change('status',filter.value)}
            className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${(params.status??'')===filter.value?'bg-primary/10 text-primary ring-1 ring-primary/20':'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}>{t(filter.label)}</button>)}
        </div>
        <div className="trade-table-actions ml-auto flex shrink-0 items-center gap-3">
          <Button type="button" size="sm" onClick={()=>setDestination(true)}><Plus className="size-3.5"/>{t('New Trade')}</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:flex sm:flex-none">
          <DatePicker label={t('From')} placeholder="From" value={params.start??''} max={params.end} onChange={value=>change('start',value)}/>
          <DatePicker label={t('To')} placeholder="To" value={params.end??''} min={params.start} onChange={value=>change('end',value)}/>
        </div>
        <button type="button" role="switch" aria-checked={synthetic} aria-label={t('Include synthetic sample data')} onClick={()=>change('include_synthetic',synthetic?'':'true')}
          className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/20 ${synthetic?'border-amber-500/40 bg-amber-500/10 text-amber-300':'border-hairline bg-surface-raised text-ink-secondary hover:text-ink'}`}>
          <FlaskConical className="size-3.5"/>{t('Sample data')}
          <span aria-hidden className={`relative h-3.5 w-6 rounded-full transition-colors ${synthetic?'bg-amber-400/80':'bg-zinc-700'}`}><span className={`absolute top-0.5 size-2.5 rounded-full transition-all ${synthetic?'left-3 bg-zinc-950':'left-0.5 bg-zinc-400'}`}/></span>
        </button>
        {(params.start||params.end)&&<Button type="button" size="sm" variant="ghost" className="text-ink-muted" onClick={()=>setUrl(current=>{const next=new URLSearchParams(current);next.delete('start');next.delete('end');next.delete('page');return next;})}>{t('Clear dates')}</Button>}
        {drills.map(key=><Button key={key} type="button" size="sm" variant="outline" onClick={()=>change(key,'')}><X className="size-3.5"/>{t(DRILL_FILTERS[key])}</Button>)}
      </div>
      {synthetic&&<p role="status" className="text-xs text-amber-400">{t('Synthetic sample data included')}</p>}
      <GlobalTrades params={params} change={change} destination={destination} setDestination={setDestination}/>
    </div>
  </AppShell>;
}

function GlobalTrades({params,change,destination,setDestination}) {
  const {t}=useLanguage();
  const {data,loading,error,refetch}=useGlobalJournalData('trades',params);
  const context=useJournal();
  const [editor,setEditor]=useState(null);
  function complete(){setEditor(null);context.refreshAnalytics();refetch();}
  const trades=data?.results??[];
  const count=data?.count??0;
  const page=Number(params.page??1);
  const pages=Math.max(1,Math.ceil(count/PAGE_SIZE));
  const hasFilters=['search','status','start','end',...Object.keys(DRILL_FILTERS)].some(key=>params[key]);
  const sortField=params.ordering?.includes('pnl_r')?'r':params.ordering?.includes('asset')?'asset':'date';
  const sortDir=params.ordering?.startsWith('-')||!params.ordering?'desc':'asc';
  function onSort(field){
    const value=SORT_FIELDS[field];
    const dir=sortField===field&&sortDir==='desc'?'':'-';
    change('ordering',`${dir}${value},${dir}id`);
  }
  return <>
    {error&&<div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-zinc-700 px-4 py-3 text-sm text-zinc-300"><span>{error}{data?` ${t('Showing the previous results.')}`:''}</span><Button size="sm" variant="outline" onClick={refetch}>{t('Retry')}</Button></div>}
    <div aria-busy={loading}>
      {loading&&!data?<TableSkeleton/>:trades.length?<TradeTable totalCount={count} updating={loading&&!!data} trades={trades} journalId="all" showJournal displayUnit="R" sort={{field:sortField,dir:sortDir}} onSort={onSort} onRowClick={trade=>{const journal=context.journals.find(j=>j.id===trade.journal.id);if(journal)setEditor({journal,trade});}}/>
        :!error?<EmptyTrades hasFilters={hasFilters}/>:null}
    </div>
    {pages>1&&<div className="flex items-center justify-between gap-2 pt-1">
      <span className="text-xs text-zinc-500">{t('Page')} {page} {t('of')} {pages}</span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" disabled={loading||!data?.previous} onClick={()=>change('page',page-1>1?String(page-1):'')}>{t('Previous')}</Button>
        <Button size="sm" variant="outline" disabled={loading||!data?.next} onClick={()=>change('page',String(page+1))}>{t('Next')}</Button>
      </div>
    </div>}
    <Dialog open={destination} onOpenChange={open=>!open&&setDestination(false)}><DialogContent><DialogHeader><DialogTitle>{t('Choose destination journal')}</DialogTitle><DialogDescription>{t('Select the journal whose configuration and fields will be used.')}</DialogDescription></DialogHeader><div className="max-h-[60vh] space-y-2 overflow-y-auto">{context.activeJournals.map(journal=><Button key={journal.id} className="w-full justify-between" variant="outline" onClick={()=>{setEditor({journal,trade:null});setDestination(false);}}><span className="truncate">{journal.name}</span><span className="text-xs text-ink-muted">{t(journal.journalType==='backtest'?'Backtesting':'Trading')}</span></Button>)}</div></DialogContent></Dialog>
    {editor&&<GlobalTradeEditor {...editor} onClose={complete}/>}
  </>;
}
