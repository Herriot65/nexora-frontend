import {chartTheme} from './chartTheme';
// Counts supplied by the existing per-scope classifier; no inferred outcomes.
export default function OutcomeStrip({wins,losses,breakEven}) {
 const counts=[wins,losses,breakEven];
 const total=counts.reduce((sum,n)=>sum+n,0);
 if(!total)return null;
 return <div aria-hidden="true" className="mt-3 flex h-[3px] w-full gap-px overflow-hidden rounded-sm">{counts.map((n,i)=><span key={i} style={{width:`${n/total*100}%`,background:[chartTheme.profit,chartTheme.loss,chartTheme.neutral][i],opacity:.65}}/>)}</div>;
}
