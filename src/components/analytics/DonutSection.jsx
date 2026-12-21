import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useState } from "react";

import { buildDonutSegments, formatPercent, formatRatio, formatValue } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import InfoTip from "@/components/ui/InfoTip";

import AnalyticsCard, { CardHeading } from "./AnalyticsCard";

const RING_RADIUS = 50;
const RING_STROKE = 6;
const STREAK_DEFINITIONS = {
  "Longest win streak": "The most winning trades you had in a row.",
  "Longest loss streak": "The most losing trades you had in a row.",
};

function Donut({ values, colors, centerValue, centerLabel, centerNote, labels, valueLabels = values, hovered, onHover }) {
  useLanguage();
  const circumference = 2 * Math.PI * RING_RADIUS;
  const segments = buildDonutSegments(values);

  return (
    <div className="analytics-donut relative size-[124px] shrink-0">
      <svg
        role="img"
        aria-label={centerLabel}
        viewBox="0 0 124 124"
        className="size-full -rotate-90"
      >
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
            stroke={colors[index]}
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
        {hovered === null && centerNote && (
          <span data-break-even-note className="mt-0.5 text-[10px] leading-3 text-ink-muted opacity-80">{centerNote}</span>
        )}
      </div>
    </div>
  );
}

// A compact on/off switch: the track colour and knob position show the state at a glance.
function BreakEvenSwitch({ checked, onChange }) {
  useLanguage();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={t("Include break-even in win rate")}
      onClick={onChange}
      className="group inline-flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1 text-[11px] leading-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-4 w-7 shrink-0 rounded-full border transition-colors duration-200",
          checked
            ? "border-transparent bg-[color-mix(in_srgb,var(--profit)_72%,transparent)]"
            : "border-hairline-strong bg-surface-raised group-hover:border-ink-muted",
        )}
      >
        <span
          className={cn(
            "absolute left-[1px] top-1/2 size-3 -translate-y-1/2 rounded-full shadow-sm transition-transform duration-200 motion-reduce:transition-none",
            checked ? "translate-x-3 bg-surface-card" : "bg-ink-muted",
          )}
        />
      </span>
      <span className={cn("whitespace-nowrap transition-colors", checked ? "text-ink-secondary" : "text-ink-muted")}>{t("Include break-even")}</span>
    </button>
  );
}

function LegendRow({ color, label, value, hovered, onHover, index, interactive = true }) {
  useLanguage();
  return (
    <div
      className={cn(
        "grid cursor-default items-center gap-x-1.5 rounded-md px-1.5 py-2 text-[12px] leading-5 transition-colors",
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
  const [includeBreakEven,setIncludeBreakEven]=useState(false);
  const winRate=includeBreakEven ? (summary.closedCount ? formatPercent(summary.winRate) : "—") : (summary.decidedCount ? formatPercent(summary.decidedWinRate) : "—");
  const payoff = formatRatio(summary.payoff);

  return (
    <div className="analytics-outcomes-grid grid grid-cols-1 items-stretch gap-5" data-outcomes-combined>
      <DonutCard
        title={t("Win / loss")}
        action={<BreakEvenSwitch checked={includeBreakEven} onChange={()=>{setIncludeBreakEven(value=>!value);setOutcomeHover(null);}} />}
      >
        <Donut
          values={[summary.wins, summary.losses, includeBreakEven ? summary.breakEven : 0]}
          valueLabels={[summary.wins, summary.losses, summary.breakEven]}
          colors={["var(--profit)", "var(--loss)", "var(--chart-neutral)"]}
          centerValue={winRate}
          labels={[t("Wins"), t("Losses"), t("Break-even")]}
          centerLabel={t("Win rate")}
          centerNote={summary.breakEven > 0 ? t(includeBreakEven ? "incl. {count} BE" : "excl. {count} BE", { count: summary.breakEven }) : null}
          hovered={outcomeHover}
          onHover={setOutcomeHover}
        />
        <div className="w-full min-w-0 space-y-1">
          <LegendRow
            color="var(--profit)"
            label={t("Wins")}
            value={summary.wins}
            hovered={outcomeHover}
            onHover={setOutcomeHover}
            index={0}
          />
          <LegendRow
            color="var(--loss)"
            label={t("Losses")}
            value={summary.losses}
            hovered={outcomeHover}
            onHover={setOutcomeHover}
            index={1}
          />
          <LegendRow
            color="var(--chart-neutral)"
            label={t("Break-even")}
            value={summary.breakEven}
            hovered={outcomeHover}
            onHover={setOutcomeHover}
            index={2}
            interactive={includeBreakEven}
          />
          <div data-outcome-streaks className="mt-2 space-y-1 border-t border-hairline pt-2">
            {[["Longest win streak", summary.maxWinStreak], ["Longest loss streak", summary.maxLossStreak]].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-2 px-1.5 py-1 text-[12px] leading-4">
                <span className="flex min-w-0 items-center gap-1 text-ink-secondary"><span className="min-w-0 break-words">{t(label)}</span><InfoTip label={label} text={STREAK_DEFINITIONS[label]} /></span>
                <span className="font-medium tabular-nums text-ink">{value ?? 0}</span>
              </div>
            ))}
          </div>
        </div>
      </DonutCard>

      <DonutCard title={t("Avg win / loss")} action={<InfoTip label="Payoff ratio" text="Shows how your average win compares with your average loss." />}>
        <Donut
          values={[summary.avgWin, Math.abs(summary.avgLoss)]}
          valueLabels={[formatValue(summary.avgWin,unit),formatValue(summary.avgLoss,unit)]}
          colors={["var(--profit)", "var(--loss)"]}
          centerValue={payoff}
          labels={[t("Avg win"), t("Avg loss")]}
          centerLabel={t("Payoff ratio")}
          hovered={profitHover}
          onHover={setProfitHover}
        />
        <div className="w-full min-w-0">
          <div className="space-y-1">
            <LegendRow
              color="var(--profit)"
              label={t("Avg win")}
              value={formatValue(summary.avgWin, unit)}
              hovered={profitHover}
              onHover={setProfitHover}
              index={0}
            />
            <LegendRow
              color="var(--loss)"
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
