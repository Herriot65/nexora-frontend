import {usePlotArea,useYAxisScale} from 'recharts';
import {chartTheme as theme} from './chartTheme';

export default function RechartsEquityGradients({id,peak=0}) {
  const plot=usePlotArea(),scale=useYAxisScale();
  if(!plot||!scale)return null;
  const zero=scale(0);
  if(!Number.isFinite(zero)||!plot.height)return null;
  const offset=value=>Math.max(0,Math.min(1,(value-plot.y)/plot.height));
  const split=offset(zero),peakY=scale(peak),top=offset(Number.isFinite(peakY)?Math.min(peakY,zero):plot.y);
  return <defs>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={plot.y} x2="0" y2={plot.y+plot.height}><stop offset={split} stopColor={theme.equityEdge}/><stop offset={split} stopColor={theme.equityLossEdge}/></linearGradient>
    <linearGradient id={`${id}-area`} gradientUnits="userSpaceOnUse" x1="0" y1={plot.y} x2="0" y2={plot.y+plot.height}>
      <stop offset="0" stopColor={theme.areaTop}/><stop offset={top} stopColor={theme.areaTop}/>
      <stop offset={top+(split-top)*.55} stopColor={theme.areaMid}/><stop offset={split} stopColor={theme.areaBottom}/><stop offset={split} stopColor={theme.lossAreaBottom}/>
      <stop offset="1" stopColor={theme.lossAreaTop}/>
    </linearGradient>
  </defs>;
}
