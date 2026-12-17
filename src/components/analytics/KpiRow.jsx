import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { formatPercent, formatRatio, formatValue } from "@/lib/analytics";
import OutcomeStrip from "@/components/charts/OutcomeStrip";
import InfoTip from "@/components/ui/InfoTip";
import { cn } from "@/lib/utils";

function valueTone(value) {
  if (!Number.isFinite(Number(value)) || Number(value) === 0) return "text-ink";
  return Number(value) > 0 ? "text-profit" : "text-loss";
}

const DEFINITIONS = {
  "Avg win": "The average profit across your winning trades.",
  "Avg loss": "The average loss across your losing trades.",
  "Win streak": "The most winning trades you had in a row.",
  "Loss streak": "The most losing trades you had in a row.",
  "Net result": "Your total result from completed trades in the current view.",
  "Closed trades": "The number of trades completed in this period.",
  "Win rate": "The share of completed trades that were profitable.",
  "Profit factor": "Shows whether your gains outweigh your losses. Higher values mean stronger performance.",
  Expectancy: "Your average result per completed trade.",
  "Payoff ratio": "Shows how your average win compares with your average loss.",
  "Max drawdown": "The steepest fall in your results from a previous peak.",
};
export function KpiCard({ label, value, detail, tone = "text-ink", outcomes }) {
  useLanguage();
  return (
    <div className="analytics-card relative min-w-0 overflow-hidden rounded-xl border border-hairline bg-surface-card px-4 py-4 min-[900px]:px-5 min-[900px]:py-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] leading-4 text-ink-secondary">{t(label)}</p>
        <InfoTip label={label} text={DEFINITIONS[label]} />
      </div>
      <p
        className={cn(
          "analytics-kpi-value mt-2 font-medium leading-9 tracking-[-0.045em] tabular-nums",
          tone,
        )}
      >
        {value}
      </p>
      {outcomes && <OutcomeStrip {...outcomes}/>}
      {detail && <p className="mt-2 text-[12px] leading-5 text-ink-muted">{t(detail)}</p>}
    </div>
  );
}

function StripCell({ label, value, detail, tone = "text-ink" }) {
  useLanguage();
  return (
    <div className="min-w-0 bg-surface-card px-4 py-3.5 min-[900px]:px-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] leading-4 text-ink-secondary">{t(label)}</p>
        <InfoTip label={label} text={DEFINITIONS[label]} />
      </div>
      <p className={cn("mt-1.5 text-[15px] font-medium leading-5 tabular-nums", tone)}>
        <span>{value}</span>{" "}
        {detail && <span className="ml-1 text-[12px] font-normal text-ink-muted">{t(detail)}</span>}
      </p>
    </div>
  );
}

export default function KpiRow({ summary, unit, summaryOnly = false, overview = false, children }) {
  useLanguage();
  const hero = [
    {
      label: "Net result",
      value: formatValue(summary?.net, unit),
      detail: `${summary?.closedCount ?? 0} trades`,
      tone: valueTone(summary?.net),
    },
    {
      label: overview ? "Win rate" : "Expectancy",
      value: overview ? (summary?.closedCount ? formatPercent(summary.winRate) : "—") : formatValue(summary?.expectancy, unit),
      detail: overview ? "of closed trades" : "per trade",
      tone: overview ? "text-ink" : valueTone(summary?.expectancy),
    },
    {
      label: "Profit factor",
      value: summary?.profitFactor == null && summary?.grossProfit > 0 ? "∞" : formatRatio(summary?.profitFactor),
      detail: "",
      tone: "text-ink",
    },
    {
      label: "Max drawdown",
      value: formatValue(summary?.maxDrawdown, unit),
      detail: "",
      tone: "text-loss",
    },
  ];

  const overviewHero = [
    {...hero[0], detail: "From closed trades"},
    hero[1],
    hero[3],
    {label: "Closed trades", value: String(summary?.closedCount ?? 0), detail: "In the selected period", tone: "text-ink"},
  ];

  const strip = [
    {
      label: "Avg win",
      value: formatValue(summary?.avgWin, unit),
      detail: "",
      tone: "text-profit",
    },
    {
      label: "Avg loss",
      value: formatValue(summary?.avgLoss, unit),
      detail: "",
      tone: "text-loss",
    },
    {
      label: "Win streak",
      value: String(summary?.maxWinStreak ?? 0),
      detail: "",
      tone: "text-ink",
    },
    {
      label: "Loss streak",
      value: String(summary?.maxLossStreak ?? 0),
      detail: "",
      tone: "text-ink",
    },
  ];

  return (
    <div data-testid="analytics-kpis" className="space-y-4">
      <div className="analytics-hero-grid grid grid-cols-2 items-stretch gap-4">
        {(overview ? overviewHero : hero).map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} outcomes={kpi.label === "Win rate" ? {wins:summary.wins,losses:summary.losses,breakEven:summary.breakEven} : undefined} />
        ))}
      </div>

      {children}

      {!summaryOnly && <div className="analytics-stats-grid grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline">
        {strip.map((stat) => (
          <StripCell key={stat.label} {...stat} />
        ))}
      </div>}
    </div>
  );
}
