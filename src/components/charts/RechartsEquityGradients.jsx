import {usePlotArea,useYAxisScale} from 'recharts';
import {chartTheme as theme} from './chartTheme';
import {equityGradientStart} from './equityGeometry';

export default function RechartsEquityGradients({id}) {
  const plot=usePlotArea(),scale=useYAxisScale();
  if(!plot||!scale)return null;
  const zero=scale(0);
  if(!Number.isFinite(zero)||!plot.height)return null;
  const offset=value=>Math.max(0,Math.min(1,(value-plot.y)/plot.height));
  const split=offset(zero);
  return <defs>
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={plot.y} x2="0" y2={plot.y+plot.height}><stop offset={split} stopColor={theme.equityProfit}/><stop offset={split} stopColor={theme.equityLoss}/></linearGradient>
    <linearGradient id={`${id}-area`} gradientUnits="userSpaceOnUse" x1="0" y1={plot.y} x2="0" y2={plot.y+plot.height}>
      <stop offset="0" stopColor={theme.areaTop}/><stop offset={offset(equityGradientStart(plot.y,zero))} stopColor={theme.areaTop}/>
      <stop offset={split} stopColor={theme.areaBottom}/><stop offset={split} stopColor={theme.lossAreaBottom}/>
      <stop offset="1" stopColor={theme.lossAreaTop}/>
    </linearGradient>
  </defs>;
}
