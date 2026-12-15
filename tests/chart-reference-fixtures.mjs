// Synthetic visual fixture: 96 source trades, not traced artwork or production data.
import {computeAnalytics} from '../src/lib/analytics.js';
export const journal={id:1,name:'Reference review',journal_type:'trading',currency:'USD',starting_capital:'10000',break_even_method:'ratio',break_even_value:'0',is_archived:false};
export const expectedMonths=[2.4,5.6,-3.2,7.2,9.6,-1.6,4,7.2,6.4,-.8,-4,3.2];
const bases=[.3,.7,-.4,.9,1.2,-.2,.5,.9,.8,-.1,-.5,.4];
export const rows=bases.flatMap((base,month)=>Array.from({length:8},(_,i)=>{const value=Number((base+(i%2?.6:-.6)).toFixed(2));return{id:month*8+i+1,entry_datetime:new Date(Date.UTC(2026,month,2+i*3,10)).toISOString(),exit_datetime:new Date(Date.UTC(2026,month,2+i*3,11)).toISOString(),pnl_r:value,pnl_amount:value*100,risk_percent:1,asset:'EURUSD',side:'BUY'};}));
const analytics=computeAnalytics(rows),s=analytics.summary;
let cumulative=0;
const monthly=analytics.months.map(month=>({month:`2026-${String(month.month+1).padStart(2,'0')}-01`,total_r:month.totalR,trade_count:month.count,eligible_count:month.count}));
export const performance={scope:{journal:'all',journal_type:'trading',include_synthetic:false},metrics:{total_trades:96,closed_count:96,open_count:0,r_eligible_count:96,missing_r_count:0,wins:s.wins,losses:s.losses,break_even:s.breakEven,total_r:s.totalR,average_r:36/96,win_rate:s.winRate,profit_factor_r:s.profitFactor},currencies:[{currency:'USD',pnl:'3600',eligible_count:96,missing_count:0}],series:monthly.map(month=>({date:month.month,cumulative_r:cumulative+=month.total_r,total_r:month.total_r,eligible_count:month.eligible_count})),period:'monthly',normalized_max_drawdown_r:s.maxDrawdown,series_truncated:false,
by_journal:{rows:[{journal__id:1,journal__name:journal.name,total_r:36,eligible_count:96,trade_count:96}],truncated:false},by_asset:{rows:[{journal__name:journal.name,asset__symbol:'EURUSD',total_r:36,eligible_count:96,trade_count:96}],truncated:false},monthly:{rows:monthly,truncated:false},yearly:{rows:[{year:'2026-01-01',total_r:36,eligible_count:96,trade_count:96}],truncated:false},by_day:{rows:[],truncated:false},by_hour:{rows:[],truncated:false}};
