import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useId, useState } from "react";
import {
  Line,
  ComposedChart,
  Area,
  ResponsiveContainer,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEquityCurve } from "@/hooks/useEquityCurve";
import { formatDate, formatR } from "@/lib/formatters";

import {equityDisplayPoints,equityInterpolation,equityPointBudget,equityTickIndices} from "@/components/charts/equityGeometry";
import RechartsEquityGradients from "@/components/charts/RechartsEquityGradients";
import {chartTheme as theme} from "@/components/charts/chartTheme";
import TooltipSurface from "@/components/charts/ChartTooltip";
import "@/components/charts/charts.css";
import ChartCard from "./ChartCard";
import EmptyState from "./EmptyState";
import ErrorMessage from "./ErrorMessage";

const PERIODS = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

function ChartTooltip({ active, payload, label }) {
  useLanguage();
  if (!active || !payload?.length) return null;

  return (
    <TooltipSurface title={formatDate(payload[0]?.payload?.date??label)}><p className="font-medium" style={{color:payload[0].value < 0 ? theme.loss : theme.profit}}>{formatR(payload[0].value)}</p></TooltipSurface>
  );
}

export default function EquityCurveChart({ series, normalized = false }) {
  useLanguage();
  const gradientId=useId().replaceAll(":", "");
  const [chartWidth,setChartWidth]=useState(300);
  const [period, setPeriod] = useState("weekly");
  const query = useEquityCurve(period);
  const { loading, error, refetch } = series ? {loading:false,error:null,refetch:query.refetch} : query;
  const data = series ?? query.data;
  const indices=(data??[]).flatMap((point,i)=>point.equity_r!=null&&Number.isFinite(Number(point.equity_r))?[i]:[]);
  const interpolation=equityInterpolation();
  // Dense series draw a calmer curve through a subset of recorded points; the tooltip
  // still reads every point. Series with missing values keep every point so gaps stay visible.
  const gapFree=indices.length===0||indices.at(-1)-indices[0]+1===indices.length;
  const drawn=new Set(gapFree?equityDisplayPoints(indices.map(i=>({x:i,y:Number(data[i].equity_r)})),equityPointBudget(chartWidth-56)).filter(Boolean).map(point=>point.x):indices);
  const chartData=(data??[]).map((point,i)=>({...point,_equity_index:i,_equity_drawn:drawn.has(i)?point.equity_r:undefined}));
  const peak=Math.max(0,...indices.map(i=>Number(data[i].equity_r)));
  const ticks=equityTickIndices(indices.length,chartWidth<600?3:6).map(i=>indices[i]);


  const periodToggle = (
    <div className="flex gap-1">
      {PERIODS.map((p) => (
        <Button
          key={p.value}
          variant={period === p.value ? "default" : "outline"}
          size="xs"
          onClick={() => setPeriod(p.value)}
        >
          {p.label}
        </Button>
      ))}
    </div>
  );

  let content;

  if (loading) {
    content = <Skeleton className="h-[260px] w-full rounded-lg" />;
  } else if (error) {
    content = <ErrorMessage message={error} onRetry={refetch} />;
  } else if (!indices.length) {
    content = (
      <EmptyState
        title={t(normalized ? "No realized R data" : "No equity data yet")}
        description={t("Close some trades to see your cumulative R curve.")}
      />
    );
  } else {
    content = (
      <div className="nx-performance-plot"><ResponsiveContainer onResize={width=>setChartWidth(width)} width="100%" height="100%" initialDimension={{width:300,height:224}}>
        <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <RechartsEquityGradients id={gradientId} peak={peak}/>
          <XAxis
            dataKey="_equity_index" type="number" domain={[0,Math.max(0,data.length-1)]}
            ticks={ticks} interval={0}
            tick={({x,y,payload})=><text data-equity-tick data-point-index={payload.value} x={x} y={y+12} textAnchor={indices.length===1?'middle':payload.value===indices[0]?'start':payload.value===indices.at(-1)?'end':'middle'} fill="var(--ink-muted)" fontSize={theme.axisSize}>{formatDate(data[payload.value]?.date)}</text>}
            stroke="var(--ink-muted)"
            fontSize={theme.axisSize}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tickFormatter={(v) => `${v}R`}
            stroke="var(--ink-muted)"
            fontSize={theme.axisSize}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <ReferenceLine y={0} stroke={theme.equityBaseline} strokeWidth={theme.baselineWidth}/>
          <Tooltip content={<ChartTooltip />} cursor={{stroke:theme.baseline,strokeWidth:.75}} />
          <Area type={interpolation} dataKey="_equity_drawn" baseValue={0} fill={`url(#${gradientId}-area)`} fillOpacity={1} stroke="none" isAnimationActive={false} connectNulls={gapFree} tooltipType="none" activeDot={false}/>
          <Line type={interpolation} dataKey="_equity_drawn" stroke={indices.every(i=>Number(data[i].equity_r)===0)?theme.neutral:`url(#${gradientId})`} strokeWidth={theme.edge} dot={false} activeDot={false} isAnimationActive={false} connectNulls={gapFree} tooltipType="none"/>
          <Line
            type={interpolation}
            dataKey="equity_r"
            stroke="none"
            dot={indices.length===1?{r:theme.activeRadius,fill:Number(data[indices[0]].equity_r)===0?theme.neutral:data[indices[0]].equity_r<0?theme.equityLoss:theme.equityProfit,stroke:"none"}:false}
            activeDot={({cx,cy,payload})=>Number.isFinite(cx)&&Number.isFinite(cy)?<circle cx={cx} cy={cy} r={theme.activeRadius+1} fill={Number(payload?.equity_r)<0?theme.loss:theme.profit} stroke="var(--surface-card)" strokeWidth={2}/>:null}
            isAnimationActive={false}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer></div>
    );
  }

  return (
    <ChartCard
      title={t(normalized ? "Normalized R performance" : "Equity Curve")}
      action={series ? null : periodToggle}
    >
      {content}
    </ChartCard>
  );
}
