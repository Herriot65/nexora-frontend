import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useChartWidth } from "@/hooks/useChartWidth";
import { useId, useState } from "react";
import { formatAxisTick, formatDateLabel, formatValue, niceTicks } from "@/lib/analytics";
import "@/components/charts/charts.css";
import {equityDisplayPoints,equityPaths,equityPointBudget,equityTickIndices} from "@/components/charts/equityGeometry";
import PerformanceGradients from "@/components/charts/PerformanceGradients";
import { chartTheme as theme } from "@/components/charts/chartTheme";
import AnalyticsCard, { CardHeading, EmptyChart } from "./AnalyticsCard";

export default function EquitySection({ analytics, compact = false, equityOnly = false }) {
  useLanguage();
  const [chartRef, width] = useChartWidth();
  const id = useId().replaceAll(":", "");
  const right = width - 16;
  const mobile = width < 500;
  const plotHeight = mobile ? 164 : compact ? 196 : 224;
  const drawdownTop = plotHeight + 48;
  const drawdownHeight = mobile ? 40 : 48;
  const height = equityOnly ? plotHeight + 48 : drawdownTop + drawdownHeight + 32;
  const { equityCurve: points = [], unit } = analytics;
  const [index, setIndex] = useState(null);
  const point = index === null ? null : points[index] ?? null;
  const low = Math.min(0, ...points.map(p => p.equity));
  const high = Math.max(0, ...points.map(p => p.equity));
  const padding = (high-low || 1)*.04;
  const paddedLow = low < 0 ? low-padding : 0;
  const paddedHigh = high > 0 ? high+padding : low < 0 ? 0 : 1;
  // Round the frame out to the next labelled step so the curve has headroom under a top label.
  const niceFrame = niceTicks(paddedLow,paddedHigh,5);
  const domainLow = paddedLow;
  const domainHigh = Math.max(paddedHigh, niceFrame.find(value=>value>=paddedHigh) ?? paddedHigh);
  const ticks = niceFrame.filter(value=>value>=domainLow && value<=domainHigh);
  const ddTicks = niceTicks(Math.min(0, ...points.map(p => p.drawdown)), 0, 3);
  const x = i => 48 + i / Math.max(1, points.length - 1) * (width - 64);
  const y = v => 10 + plotHeight - (v - domainLow) / (domainHigh - domainLow) * plotHeight;
  const dy = v => drawdownTop + v / (ddTicks[0] || -1) * drawdownHeight;
  const path = (fn, key) => points.map((p, i) => `${i ? "L" : "M"}${x(i)},${fn(p[key])}`).join(" ");
  const plotted=points.map((point,index)=>point.equity==null||!Number.isFinite(Number(point.equity))?null:{x:x(index),y:y(point.equity)});
  const equity=equityPaths(equityDisplayPoints(plotted,equityPointBudget(width-64)),y(0));
  const peakY=Math.min(y(0),...plotted.filter(Boolean).map(p=>p.y));
  const indices=points.flatMap((p,i)=>p.equity!=null&&Number.isFinite(Number(p.equity))?[i]:[]);
  const labelIndices=equityTickIndices(indices.length,mobile?4:6).map(i=>indices[i]);
  const select = event => {
    const box = event.currentTarget.getBoundingClientRect();
    setIndex(Math.max(0, Math.min(points.length - 1, Math.round(((event.clientX - box.left) / box.width * width - 48) / (width - 64) * (points.length - 1)))));
  };
  const readout = point ? `Trade #${point.seq} \u00b7 ${formatValue(point.tradeValue, unit)} \u00b7 Equity ${formatValue(point.equity, unit)}${equityOnly ? "" : ` · DD ${formatValue(point.drawdown, unit)}`}` : t("Tap or drag to inspect a trade");
  return <AnalyticsCard>
    <CardHeading title={t(equityOnly ? "Equity curve" : "Equity and drawdown")} />
    <div ref={chartRef}>{!indices.length?<EmptyChart className="h-[220px]">{t("No closed trades in this range.")}</EmptyChart>:<>
    <p className="min-h-8 px-4 pt-2 min-[900px]:px-5 text-[12px] text-ink-muted" aria-live="polite">{readout}</p>
    <svg viewBox={`0 0 ${width} ${height}`} style={{height,touchAction:"pan-y"}} className="block mb-3 w-full outline-none focus-visible:ring-1 focus-visible:ring-ink-muted" role="img" aria-label={`${equityOnly ? "Equity curve" : "Equity and drawdown"} across ${Math.max(0,points.length - 1)} trades. Use arrow keys to inspect.`} tabIndex={0}
      onPointerMove={select} onPointerDown={select} onPointerLeave={() => setIndex(null)} onFocus={() => setIndex(0)} onBlur={() => setIndex(null)}
      onKeyDown={e => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); setIndex(i => Math.max(0, Math.min(points.length - 1, (i ?? 0) + (e.key === "ArrowRight" ? 1 : -1)))); } }}>
      <PerformanceGradients id={id} plotWidth={width-64} plotHeight={plotHeight} zeroY={y(0)} peakY={peakY}/>
      {ticks.map(v => <g key={v}>{v === 0 && <line x1="48" x2={right} y1={y(v)} y2={y(v)} stroke={theme.equityBaseline} strokeWidth={theme.baselineWidth}/>}<text x="40" y={y(v)+4} textAnchor="end" fontSize={theme.axisSize} fill="var(--ink-muted)">{formatAxisTick(v, unit)}</text></g>)}
      {["above","below"].map((side,i)=><g key={side} clipPath={`url(#${id}-${side})`}>
        <path data-equity-area d={equity.area} fill={`url(#${id}-${i ? "loss" : "gain"})`}/>
      </g>)}
      {["above","below"].map((side,i)=><g key={side} clipPath={`url(#${id}-${side})`}>
        <path data-equity-line d={equity.line} fill="none" stroke={low===0&&high===0?theme.neutral:i ? theme.equityLossEdge : theme.equityEdge} strokeWidth={theme.edge} vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
      </g>)}
      {indices.length===1&&<circle data-single-equity-point cx={x(indices[0])} cy={y(points[indices[0]].equity)} r={theme.activeRadius} fill={points[indices[0]].equity<0?theme.loss:theme.profit}/>}
      {!equityOnly && <>
      <text x="48" y={drawdownTop - 12} fontSize={theme.axisSize} fill="var(--ink-muted)">{t("Drawdown")}</text>
      {ddTicks.map(v => <g key={v}><line x1="48" x2={right} y1={dy(v)} y2={dy(v)} stroke={v === 0 ? theme.baseline : theme.grid} strokeWidth="0.6" strokeDasharray={v === 0 ? undefined : "2 5"}/><text x="40" y={dy(v)+4} textAnchor="end" fontSize={theme.axisSize} fill="var(--ink-muted)">{formatAxisTick(v,unit)}</text></g>)}
      <path d={`${path(dy, "drawdown")} L${right},${drawdownTop} L48,${drawdownTop} Z`} fill={`url(#${id}-dd)`}/>
      <path d={path(dy,"drawdown")} fill="none" stroke="var(--loss)" strokeWidth={theme.drawdownLine} vectorEffect="non-scaling-stroke"/>
      </>}
      {labelIndices.map((n,i)=><text data-equity-tick data-point-index={n} key={n} x={x(n)} y={height-7} textAnchor={i===labelIndices.length-1?"end":i===0?"start":"middle"} fontSize={theme.axisSize} fill="var(--ink-muted)">{points[n]?.seq===0?t("Start"):formatDateLabel(points[n]?.date,"MMM d")}</text>)}
      {point && <g><line x1={x(index)} x2={x(index)} y1="10" y2={equityOnly ? 10 + plotHeight : drawdownTop + drawdownHeight} stroke="var(--hairline-strong)" strokeWidth="0.75"/><circle data-equity-marker cx={x(index)} cy={y(point.equity)} r={theme.activeRadius+1} fill={point.equity < 0 ? theme.loss : theme.profit} stroke="var(--surface-card)" strokeWidth="2"/>{!equityOnly && <circle cx={x(index)} cy={dy(point.drawdown)} r={theme.activeRadius} fill="var(--loss)"/>}</g>}
    </svg></>}</div>
  </AnalyticsCard>;
}
