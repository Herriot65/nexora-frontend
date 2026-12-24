import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Cell, Label, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import ChartTooltip from "@/components/charts/ChartTooltip";
import InfoTip from "@/components/ui/InfoTip";

const WIN_COLOR  = "var(--bar-gain-tip)";
const LOSS_COLOR = "var(--bar-loss-tip)";
const BE_COLOR   = "var(--bar-neutral)";

function DonutTooltip({ active, payload }) {
  useLanguage();
  if (!active || !payload?.length) return null;
  return (
    <ChartTooltip title={t(payload[0].name)}><p>{payload[0].value}{" " + t("trades")}</p></ChartTooltip>
  );
}

export default function WinLossDonut({ wins = 0, losses = 0, breakEven = 0 }) {
  useLanguage();
  const total = wins + losses + breakEven;
  const winRate = total > 0 ? Math.round((wins / total) * 10000) / 100 : 0;

  const data = [
    { name: "Wins",       value: wins,      fill: WIN_COLOR  },
    { name: "Losses",     value: losses,    fill: LOSS_COLOR },
    { name: "Break Even", value: breakEven, fill: BE_COLOR   },
  ].filter((d) => d.value > 0);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-1.5">
        <p className="text-xs font-medium text-ink-muted uppercase tracking-wider">{t("Win / Loss")}</p>
        <InfoTip text="Trade outcome distribution — wins, losses, and break-even trades. The centre shows your overall win rate." />
      </div>
      <ResponsiveContainer width="100%" height={124}>
        <PieChart>
          <Pie
            data={total > 0 ? data : [{ name: "Empty", value: 1, fill: "var(--chart-neutral)" }]}
            cx="50%"
            cy="50%"
            innerRadius={47}
            outerRadius={54}
            dataKey="value"
            isAnimationActive={false}
            strokeWidth={0}
            paddingAngle={total > 0 ? 2 : 0}
          >
            {total > 0 && data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
            <Label
              content={({ viewBox }) => {
                const { cx, cy } = viewBox;
                return (
                  <g>
                    <text x={cx} y={cy - 5} textAnchor="middle" fill="var(--ink)" fontSize={15} fontWeight={600}>
                      {winRate}%
                    </text>
                    <text x={cx} y={cy + 12} textAnchor="middle" fill="var(--text-tertiary)" fontSize={9}>{t("WIN RATE")}</text>
                  </g>
                );
              }}
            />
          </Pie>
          {total > 0 && <Tooltip content={<DonutTooltip />} />}
        </PieChart>
      </ResponsiveContainer>
      <div className="flex items-center gap-3 text-xs">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full" style={{ background: WIN_COLOR }} />
          <span className="text-ink-muted">{wins}W</span>
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-full" style={{ background: LOSS_COLOR }} />
          <span className="text-ink-muted">{losses}L</span>
        </span>
        {breakEven > 0 && (
          <span className="flex items-center gap-1">
            <span className="inline-block size-2 rounded-full" style={{ background: BE_COLOR }} />
            <span className="text-ink-muted">{breakEven}BE</span>
          </span>
        )}
      </div>
    </div>
  );
}
