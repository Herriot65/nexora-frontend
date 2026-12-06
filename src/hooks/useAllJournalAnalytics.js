import {useCallback, useMemo} from 'react';
import {fetchHubTrades} from '@/api/hub.api';
import {useJournal} from '@/journals/useJournal';
import {mapConcurrent} from '@/lib/mapConcurrent';
import {breakEvenThresholdR, computeAnalytics, effectiveStatus, filterTrades} from '@/lib/analytics';
import {useAsyncQuery} from './useAsyncQuery';

export function useAllJournalAnalytics(range='ALL') {
 const {journals,analyticsVersion}=useJournal();
 const key=journals.map(journal=>String(journal.id)).sort().join(',');
 const query=useCallback(async()=>({key,groups:await mapConcurrent(journals,3,async journal=>({id:journal.id,trades:await fetchHubTrades(journal.id)}))}),[journals,key]);
 const {data,loading,error,refetch}=useAsyncQuery(query,[key,analyticsVersion],{enabled:journals.length>0});
 const trades=useMemo(()=>{
  if(data?.key!==key)return [];
  const byId=new Map(journals.map(journal=>[String(journal.id),journal]));
  return data.groups.flatMap(group=>{
   const journal=byId.get(String(group.id));if(!journal)return [];
   const threshold=breakEvenThresholdR(journal);
   return group.trades.map(trade=>({...trade,journalId:journal.id,journalName:journal.name,effective_status:effectiveStatus(trade,threshold)}));
  });
 },[data,journals,key]);
 const filteredTrades=useMemo(()=>filterTrades(trades,{range}),[trades,range]);
 const analytics=useMemo(()=>computeAnalytics(filteredTrades,{unit:'R'}),[filteredTrades]);
 return {analytics,trades:filteredTrades,loading:journals.length>0&&(loading||(!error&&data?.key!==key)),error,refetch};
}
