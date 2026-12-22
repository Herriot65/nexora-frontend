import { useMemo, useState } from "react";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { formatPercent, formatValue } from "@/lib/analytics";
import { journalRows } from "@/lib/journalRows";
import { cn } from "@/lib/utils";
import AnalyticsCard, { CardHeading } from "@/components/analytics/AnalyticsCard";
import { NetCell, SortHeader } from "@/components/analytics/BreakdownCard";

const COLUMNS = [
  { key: "name", label: "Journal", align: "left" },
  { key: "count", label: "Trades", align: "right" },
  { key: "winRate", label: "Win rate", align: "right" },
  { key: "expectancy", label: "Expectancy", align: "right" },
  { key: "money", label: "Money", align: "right" },
  { key: "net", label: "Net R", align: "right" },
];

function money(row) {
  if (!row.hasMoney) return "\u2014";
  const sign = row.money > 0 ? "+" : row.money < 0 ? "\u2212" : "";
  return `${sign}${Math.abs(row.money).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${row.currency}`.trim();
}

export default function JournalBreakdownCard({ trades }) {
  useLanguage();
  const [sort, setSort] = useState({ key: "net", dir: "desc" });
  const rows = useMemo(() => journalRows(trades), [trades]);
  const sorted = [...rows].sort((a, b) => {
    const left = a[sort.key], right = b[sort.key];
    const result = sort.key === "name" ? String(left).localeCompare(String(right)) : (Number(left) || 0) - (Number(right) || 0);
    return sort.dir === "asc" ? result : -result;
  });
  const maxAbs = Math.max(0, ...rows.map(row => Math.abs(row.net)));
  const diverging = rows.some(row => row.net < 0);
  if (!rows.length) return null;
  return (
    <AnalyticsCard>
      <CardHeading title={t("By journal")} detail={t("How each journal contributes. Money stays in each journal's own currency.")} />
      <ul className="mt-3 divide-y divide-hairline border-t border-hairline sm:hidden">
        {sorted.map(row => (
          <li key={row.id} className="space-y-2.5 px-5 py-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-[13px] font-medium text-ink">{row.name ?? t("Unknown journal")}</span>
              <span className="shrink-0 text-[11px] tabular-nums text-ink-muted">{row.count} {t(row.count === 1 ? "trade" : "trades")} · {formatPercent(row.winRate)}</span>
            </div>
            <div role="img" aria-label={`${row.name}: ${formatValue(row.net, "R")} net, ${row.count} closed trades`}>
              <NetCell value={row.net} maxAbs={maxAbs} unit="R" diverging={diverging} />
            </div>
            <div className="flex justify-between gap-3 text-[11px] tabular-nums text-ink-muted">
              <span>{t("Expectancy")} <span className={row.expectancy > 0 ? "text-profit" : row.expectancy < 0 ? "text-loss" : "text-ink-secondary"}>{formatValue(row.expectancy, "R")}</span></span>
              <span className="text-ink-secondary">{money(row)}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto px-1 pb-2 pt-4 sm:block min-[900px]:px-3 min-[900px]:pb-3">
        <table className="w-full min-w-[680px] border-collapse">
          <thead>
            <tr>
              {COLUMNS.map(column => (
                <th key={column.key} scope="col" aria-sort={sort.key === column.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  className={cn("px-3 pb-3 font-normal", column.align === "right" ? "text-right" : "sticky left-0 z-[1] bg-surface-card text-left", column.key === "net" && "w-[220px]")}>
                  <SortHeader column={column} sort={sort} onSort={key => setSort(current => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }))} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map(row => (
              <tr key={row.id} className="group border-t border-hairline transition-colors hover:bg-surface-raised">
                <th scope="row" className="sticky left-0 z-[1] bg-surface-card px-3 py-3.5 text-left font-normal transition-colors group-hover:bg-surface-raised">
                  <span className="block max-w-[200px] truncate text-[13px] font-medium text-ink">{row.name ?? t("Unknown journal")}</span>
                  {row.open > 0 && <span className="text-[11px] text-ink-muted">{row.open} {t(row.open === 1 ? "open trade" : "open trades")}</span>}
                </th>
                <td className="px-3 py-3.5 text-right text-[12px] tabular-nums text-ink-muted">{row.count}</td>
                <td className="px-3 py-3.5 text-right text-[12px] tabular-nums text-ink-muted">{formatPercent(row.winRate)}</td>
                <td className={cn("px-3 py-3.5 text-right text-[12px] tabular-nums", row.expectancy > 0 ? "text-profit" : row.expectancy < 0 ? "text-loss" : "text-ink-secondary")}>{formatValue(row.expectancy, "R")}</td>
                <td className="px-3 py-3.5 text-right text-[12px] tabular-nums text-ink-secondary">{money(row)}</td>
                <td className="py-3 pl-3 pr-3">
                  <div role="img" aria-label={`${row.name}: ${formatValue(row.net, "R")} net, ${row.count} closed trades`}>
                    <NetCell value={row.net} maxAbs={maxAbs} unit="R" diverging={diverging} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AnalyticsCard>
  );
}
