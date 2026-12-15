import {useCallback} from 'react';
import {useAsyncQuery} from './useAsyncQuery';
import {fetchGlobalTrades, fetchGlobalPerformance} from '@/api/global.api';
import {useAuth} from '@/auth/useAuth';
import {useJournal} from '@/journals/useJournal';
export function useGlobalJournalData(section, params) {
  const {user}=useAuth();
  const {analyticsVersion}=useJournal();
  const identity=JSON.stringify([user?.id, section, params]);
  const load=useCallback(()=>section==='trades' ? fetchGlobalTrades(params) : fetchGlobalPerformance(params,section),[section,params]);
  return useAsyncQuery(load,[identity,analyticsVersion]);
}
