import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useId, useState } from "react";

import { buildDonutSegments, formatPercent, formatRatio, formatValue } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import RingFills from "@/components/charts/RingFills";
import { chartTheme as theme } from "@/components/charts/chartTheme";
import InfoTip from "@/components/ui/InfoTip";

import AnalyticsCard, { CardHeading } from "./AnalyticsCard";
import BreakEvenSwitch from "./BreakEvenSwitch";
import { setIncludeBreakEven, useAnalyticsView } from "@/hooks/useAnalyticsView";

const RING_RADIUS = 50;
const RING_STROKE = 8;

function Donut({ values, colors, centerValue, centerLabel, labels, valueLabels = values, hovered, onHover }) {
  useLanguage();
  const circumference = 2 * Math.PI * RING_RADIUS;
  const segments = buildDonutSegments(values);
  const id = useId().replaceAll(":", "");

  return (
    <div className="analytics-donut relative size-[124px] shrink-0">
      <svg
        role="img"
        aria-label={centerLabel}
        viewBox="0 0 124 124"
        className="size-full -rotate-90"
      >
        <RingFills id={id} colors={colors}/>
        <circle
          cx="62"
          cy="62"
          r={RING_RADIUS}
          fill="none"
          stroke="var(--surface-raised)"
          strokeWidth={RING_STROKE}
        />
        {segments.map((segment, index) => segment.length > 0 && (
          <circle
            key={`${colors[index]}-${segment.start}`}
            cx="62"
            cy="62"
            r={RING_RADIUS}
            fill="none"
            data-donut-segment
            stroke={`url(#${id}-${index})`}
            strokeWidth={RING_STROKE}
            strokeDasharray={`${segment.length * circumference} ${circumference}`}
            strokeDashoffset={-segment.start * circumference}
            strokeLinecap="butt"
            className="cursor-pointer transition-opacity duration-150"
            opacity={hovered === null || hovered === index ? 1 : 0.25}
            tabIndex={0}
            role="button"
            aria-label={`${labels[index]}: ${valueLabels[index]}`}
            onFocus={() => onHover(index)}
            onBlur={() => onHover(null)}
            onPointerDown={() => onHover(index)}
            onPointerEnter={event => event.pointerType !== "touch" && onHover(index)}
            onPointerLeave={event => event.pointerType !== "touch" && onHover(null)}
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[20px] font-medium leading-6 tabular-nums text-ink">
          {hovered === null ? centerValue : valueLabels[hovered]}
        </span>
        <span className="mt-0.5 text-[11px] leading-4 text-ink-muted">
          {hovered === null ? centerLabel : labels[hovered]}
        </span>

      </div>
    </div>
  );
}

function LegendRow({ color, label, value, hovered, onHover, index, interactive = true }) {
  useLanguage();
  return (
    <div
      className={cn(
        "grid cursor-default items-center gap-x-1.5 rounded-md px-1.5 py-2 text-[12px] leading-5 transition-[opacity,background-color] duration-200",
        !interactive && "opacity-50",
        hovered === index && "bg-surface-raised",
      )}
      style={{ gridTemplateColumns: "8px minmax(0,1fr) auto" }}
      tabIndex={interactive ? 0 : undefined}
      onFocus={() => interactive && onHover(index)}
      onBlur={() => onHover(null)}
      onPointerDown={() => interactive && onHover(index)}
      onPointerEnter={event => event.pointerType !== "touch" && interactive && onHover(index)}
      onPointerLeave={event => event.pointerType !== "touch" && onHover(null)}
    >
      <span className="size-2 rounded-[2px]" style={{ backgroundColor: color }} />
      <span className="min-w-0 break-words text-ink-secondary">{t(label)}</span>
      <span className="whitespace-nowrap font-medium text-right tabular-nums text-ink">
        {value}
      </span>
    </div>
  );
}

function DonutCard({ title, children, action }) {
  useLanguage();
  return (
    <AnalyticsCard className="analytics-outcome">
      <CardHeading title={title} action={action} />
      <div className="analytics-donut-layout flex flex-col items-center gap-3 px-4 pb-4 pt-3">
        {children}
      </div>

    </AnalyticsCard>
  );
}

export default function DonutSection({ analytics }) {
  useLanguage();
  const { summary, unit } = analytics;
  const [outcomeHover, setOutcomeHover] = useState(null);
  const [profitHover, setProfitHover] = useState(null);
  const { includeBreakEven } = useAnalyticsView();
  const winRate=includeBreakEven ? (summary.closedCount ? formatPercent(summary.winRate) : "—") : (summary.decidedCount ? formatPercent(summary.decidedWinRate) : "—");
  const payoff = formatRatio(summary.payoff);

  return (
    <div className="analytics-outcomes-grid grid grid-cols-1 items-stretch gap-5">
      <DonutCard
        title={t("Win / loss")}
        action={<BreakEvenSwitch checked={includeBreakEven} onChange={()=>{setIncludeBreakEven(!includeBreakEven);setOutcomeHover(null);}} />}
      >
        <Donut
          values={[summary.wins, summary.losses, includeBreakEven ? summary.breakEven : 0]}
          valueLabels={[summary.wins, summary.losses, summary.breakEven]}
          colors={[theme.win, theme.lose, theme.even]}
          centerValue={winRate}
          labels={[t("Wins"), t("Losses"), t("Break-even")]}
          centerLabel={t("Win rate")}
          hovered={outcomeHover}
          onHover={setOutcomeHover}
        />
        <div className="w-full min-w-0 space-y-1">
          <LegendRow
            color={theme.win}
            label={t("Wins")}
            value={summary.wins}
            hovered={outcomeHover}
            onHover={setOutcomeHover}
            index={0}
          />
          <LegendRow
            color={theme.lose}
            label={t("Losses")}
            value={summary.losses}
            hovered={outcomeHover}
            onHover={setOutcomeHover}
            index={1}
          />
          <LegendRow
            color={theme.even}
            label={t("Break-even")}
            value={summary.breakEven}
            hovered={outcomeHover}
            onHover={setOutcomeHover}
            index={2}
            interactive={includeBreakEven}
          />
        </div>
      </DonutCard>

      <DonutCard title={t("Avg win / loss")} action={<InfoTip label="Payoff ratio" text="Shows how your average win compares with your average loss." />}>
        <Donut
          values={[summary.avgWin, Math.abs(summary.avgLoss)]}
          valueLabels={[formatValue(summary.avgWin,unit),formatValue(summary.avgLoss,unit)]}
          colors={[theme.win, theme.lose]}
          centerValue={payoff}
          labels={[t("Avg win"), t("Avg loss")]}
          centerLabel={t("Payoff ratio")}
          hovered={profitHover}
          onHover={setProfitHover}
        />
        <div className="w-full min-w-0">
          <div className="space-y-1">
            <LegendRow
              color={theme.win}
              label={t("Avg win")}
              value={formatValue(summary.avgWin, unit)}
              hovered={profitHover}
              onHover={setProfitHover}
              index={0}
            />
            <LegendRow
              color={theme.lose}
              label={t("Avg loss")}
              value={formatValue(summary.avgLoss, unit)}
              hovered={profitHover}
              onHover={setProfitHover}
              index={1}
            />
          </div>
        </div>
      </DonutCard>
    </div>
  );
}
