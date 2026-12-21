import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useChartWidth } from "@/hooks/useChartWidth";
import { useId, useState } from "react";
import { formatAxisTick, formatDateLabel, formatValue, niceTicks } from "@/lib/analytics";
import BarGradients from "@/components/charts/BarGradients";
import { roundedBarPath } from "@/components/charts/barGeometry";
import { chartTheme as theme } from "@/components/charts/chartTheme";
import AnalyticsCard, { CardHeading, SegmentedControl } from "./AnalyticsCard";
const OPTIONS = [{value:"sequence",label:"Sequence"},{value:"distribution",label:"Distribution"}];
export default function SequenceCards({analytics, onOpenTrade}) {
  useLanguage();
  const [chartRef, width] = useChartWidth();
  const right = width - 22;
  const [view,setView] = useState("sequence");
  const [hover,setHover] = useState(null);
  const id = useId().replaceAll(":", "");
  const {rPerTrade: trades, distribution, unit, summary} = analytics;
  const sequence = view === "sequence";
  const data = sequence ? trades : distribution;
  // Tick density is a visual constraint, independent of the selected currency.
  // A fixed two-unit step generates thousands of overlapping labels in dollars.
  // Fit the axis to the actual range so the chart has no empty half below small losses.
  const values = trades.map(t => Number(t.value)).filter(Number.isFinite);
  const ticks = sequence ? niceTicks(Math.min(-1, ...values), Math.max(1, ...values), 5) : niceTicks(0,Math.max(1,...distribution.map(b=>b.count)),3);
  const low = ticks[0], high=ticks.at(-1);
  const y = v => 220 - (v-low)/(high-low)*200;
  const slot = (width - 70) / Math.max(1,data.length);
  // Wider bars than before so dense sequences read as shapes, with a small gap kept.
  const barWidth = Math.max(1, Math.min(18, slot * .66));
  const active = hover === null ? null : data[hover];
  const readout = !sequence ? "How your R-multiples are distributed, in 0.5R buckets" : active ? `Trade #${active.seq} \u00b7 ${active.asset} \u00b7 ${formatDateLabel(active.date,"EEE MMM d")} \u00b7 ${formatValue(active.value,unit)}` : t("Tap or drag to inspect a trade");
  return <AnalyticsCard>
    <CardHeading title={t("R per trade")} detail={t("Individual trade results and their distribution.")} action={<SegmentedControl label={t("R per trade view")} options={OPTIONS} value={view} onChange={v=>{setView(v);setHover(null);}}/>}/>
    <p className="min-h-11 px-5 pt-3 min-[900px]:px-6 text-[12px] text-ink-muted" aria-live="polite">{readout}</p>
    <svg ref={chartRef} viewBox={`0 0 ${width} 255`} className="block mb-4 h-[220px] min-[768px]:h-[240px] w-full" role="img" aria-label={sequence ? t("Trade results in sequence") : t("Distribution of R multiples")}>
      <BarGradients id={id}/>
      {ticks.map(v=><g key={v}>{v!==0&&<line x1="48" x2={right} y1={y(v)} y2={y(v)} stroke={theme.grid} strokeOpacity={theme.drawdownGridOpacity} strokeWidth="0.6" strokeDasharray="2 5"/>}<text x="40" y={y(v)+4} textAnchor="end" fontSize={theme.axisSize} fill="var(--ink-muted)">{sequence?formatAxisTick(v,unit):v}</text></g>)}
      {data.map((d,i)=>{const value=sequence?d.value:d.count;const zero=sequence && d.status==="BE";const color=sequence?(zero?"ink-muted":value>0?"profit":"loss"):d.tone==="neutral"?"ink-muted":d.tone;
        return <g key={i} tabIndex={0} role="button" aria-label={sequence?`Open trade #${d.seq}: ${formatValue(value,unit)}`:`${d.label}: ${d.count} trades`} className="outline-none" onPointerEnter={()=>setHover(i)} onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(i)} onBlur={()=>setHover(null)} onClick={()=>sequence&&onOpenTrade?.(d)} onKeyDown={e=>{if(e.key==="Enter"&&sequence)onOpenTrade?.(d);}}>
          <rect x={48+i*slot} y="20" width={slot} height="200" rx="3" fill={hover===i?"var(--surface-raised)":"transparent"}/>
          {zero
            ? <rect data-result-bar x={48+(i+0.5)*slot-barWidth/2} y={y(0)-1} width={barWidth} height="2" rx="1" fill="var(--bar-neutral)"/>
            : <path data-result-bar d={roundedBarPath(48+(i+0.5)*slot-barWidth/2,y(0),y(value),barWidth)} fill={`url(#${id}-${color==="profit"?"gain":color==="loss"?"loss":"neutral"})`} opacity={hover===null||hover===i?1:.55} className="transition-opacity duration-150"/>}
          {!sequence && <text x={48+(i+0.5)*slot} y={y(value)-5} textAnchor="middle" fontSize={theme.axisSize} fill="var(--ink-secondary)">{d.count}</text>}
          {(!sequence || [1,25,50,75,100,trades.length].includes(d.seq)) && <text x={48+(i+0.5)*slot} y="244" textAnchor="middle" fontSize={theme.axisSize} fill="var(--ink-muted)">{sequence?`#${d.seq}`:d.label}</text>}
        </g>;
      })}
      <line x1="48" x2={right} y1={y(0)} y2={y(0)} stroke={theme.equityBaseline} strokeWidth={theme.baselineWidth} pointerEvents="none"/>
      {sequence && <g pointerEvents="none"><line x1="48" x2={right} y1={y(summary.expectancy)} y2={y(summary.expectancy)} stroke="var(--ink-secondary)" strokeOpacity=".7" strokeDasharray="3 4"/><text x={right} y="12" textAnchor="end" fontSize={theme.axisSize} fill="var(--ink-secondary)">{t("Expectancy") + " "}{formatValue(summary.expectancy,unit)}</text></g>}
    </svg>
  </AnalyticsCard>;
}
