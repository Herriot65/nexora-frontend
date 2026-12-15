import api from './axios';
export const fetchGlobalTrades = async params => (await api.get('/trades/', {params})).data;
export const fetchGlobalPerformance = async (params, section) => (await api.get(section === 'overview' ? '/dashboard/summary/' : '/analytics/performance/', {params})).data;
