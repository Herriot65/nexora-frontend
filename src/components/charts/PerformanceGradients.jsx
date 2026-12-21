import {chartTheme as theme} from "./chartTheme";

export default function PerformanceGradients({id,plotWidth,plotHeight,zeroY,peakY=10,drawdownTop=0,drawdownDeepY=1}) {
  return <defs>
        <linearGradient id={`${id}-gain`} gradientUnits="userSpaceOnUse" x1="0" y1={Math.min(peakY,zeroY-1)} x2="0" y2={zeroY}><stop stopColor={theme.areaTop}/><stop offset=".4" stopColor={theme.areaMid}/><stop offset="1" stopColor={theme.areaBottom}/></linearGradient>
        <linearGradient id={`${id}-loss`} gradientUnits="userSpaceOnUse" x1="0" y1={10+plotHeight} x2="0" y2={zeroY}><stop stopColor={theme.lossAreaTop}/><stop offset="1" stopColor={theme.lossAreaBottom}/></linearGradient>
        <linearGradient id={`${id}-dd`} gradientUnits="userSpaceOnUse" x1="0" y1={drawdownTop} x2="0" y2={Math.max(drawdownTop+1,drawdownDeepY)}><stop stopColor={theme.drawdownShallow}/><stop offset="1" stopColor={theme.drawdownDeep}/></linearGradient>
        <clipPath id={`${id}-above`}><rect x="48" y="0" width={plotWidth} height={Math.max(0,zeroY)}/></clipPath>
        <clipPath id={`${id}-below`}><rect x="48" y={zeroY} width={plotWidth} height={Math.max(0,plotHeight+10-zeroY)}/></clipPath>
      </defs>;
}
