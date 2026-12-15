// Synthetic, deterministic review data; never persisted to a user journal.
export const journal={id:1,name:'Visual review · USD',journal_type:'trading',currency:'USD',starting_capital:'10000',break_even_method:'ratio',break_even_value:'0',is_archived:false};
export const rows=Array.from({length:126},(_,i)=>{const r=[-1,-.5,2,1.5,0,-1,3,-.8,1.2][i%9];const date=new Date(Date.UTC(2025,10,2+i*3,8+i%9));return {id:i+1,pnl_r:r,pnl_money:r*100,risk_percent:1,entry_datetime:date.toISOString(),exit_datetime:new Date(+date+3600000).toISOString(),asset:['EURUSD','GBPUSD','XAUUSD'][i%3],side:'BUY',setup:i%2?'Trend':'Reversal'};});
let cumulative=0;
const series=rows.map(row=>({date:row.exit_datetime,cumulative_r:cumulative+=row.pnl_r}));
const total=rows.reduce((n,r)=>n+r.pnl_r,0),wins=rows.filter(r=>r.pnl_r>0).length,losses=rows.filter(r=>r.pnl_r<0).length;
const grouped=(key,fields)=>{const buckets=new Map();for(const row of rows){const k=key(row);if(!buckets.has(k))buckets.set(k,{...fields(row),trade_count:0,eligible_count:0,total_r:0});const bucket=buckets.get(k);bucket.trade_count++;bucket.eligible_count++;bucket.total_r+=row.pnl_r;}return {rows:[...buckets.values()],truncated:false};};
export const global={scope:{journal:'all',journal_type:'trading',include_synthetic:false},metrics:{total_trades:126,closed_count:126,open_count:0,r_eligible_count:126,missing_r_count:0,wins,losses,break_even:126-wins-losses,total_r:total,average_r:total/126,win_rate:wins/126*100,profit_factor_r:rows.filter(r=>r.pnl_r>0).reduce((n,r)=>n+r.pnl_r,0)/-rows.filter(r=>r.pnl_r<0).reduce((n,r)=>n+r.pnl_r,0)},currencies:[{currency:'USD',pnl:String(total*100),eligible_count:126,missing_count:0},{currency:'EUR',pnl:null,eligible_count:0,missing_count:2}],series,normalized_max_drawdown_r:-1.5,series_truncated:false,
by_journal:grouped(()=>1,()=>({journal__name:journal.name,journal__id:1})),
by_asset:grouped(r=>r.asset,r=>({journal__name:journal.name,asset__symbol:r.asset})),
monthly:grouped(r=>r.exit_datetime.slice(0,7),r=>({month:r.exit_datetime.slice(0,7)+'-01'})),
yearly:grouped(r=>r.exit_datetime.slice(0,4),r=>({year:r.exit_datetime.slice(0,4)+'-01-01'})),
by_day:grouped(r=>new Date(r.exit_datetime).getUTCDay(),r=>({day:(new Date(r.exit_datetime).getUTCDay()+6)%7+1})),
by_hour:grouped(r=>new Date(r.exit_datetime).getUTCHours(),r=>({hour:new Date(r.exit_datetime).getUTCHours()}))};
