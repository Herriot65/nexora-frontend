import {equityGradientStart} from "./equityGeometry";
import {chartTheme as theme} from "./chartTheme";

export default function PerformanceGradients({id,plotWidth,plotHeight,zeroY}) {
  return <defs>
        <linearGradient id={`${id}-gain`} gradientUnits="userSpaceOnUse" x1="0" y1={equityGradientStart(10,zeroY)} x2="0" y2={zeroY}><stop stopColor={theme.areaTop}/><stop offset="1" stopColor={theme.areaBottom}/></linearGradient>
        <linearGradient id={`${id}-loss`} gradientUnits="userSpaceOnUse" x1="0" y1={10+plotHeight} x2="0" y2={zeroY}><stop stopColor={theme.lossAreaTop}/><stop offset="1" stopColor={theme.lossAreaBottom}/></linearGradient>
        <linearGradient id={`${id}-dd`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={theme.loss} stopOpacity={theme.drawdownOpacity}/><stop offset="1" stopColor={theme.loss} stopOpacity="0"/></linearGradient>
        <clipPath id={`${id}-above`}><rect x="48" y="0" width={plotWidth} height={Math.max(0,zeroY)}/></clipPath>
        <clipPath id={`${id}-below`}><rect x="48" y={zeroY} width={plotWidth} height={Math.max(0,plotHeight+10-zeroY)}/></clipPath>
      </defs>;
}
