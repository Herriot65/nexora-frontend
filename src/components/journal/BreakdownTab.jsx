import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useCallback, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";

import { fetchHubTrades } from "@/api/hub.api";
import { useAuth } from "@/auth/useAuth";
import { useAsyncQuery } from "@/hooks/useAsyncQuery";
import {
  setAnalyticsCustomRange,
  setAnalyticsRange,
  setIncludeBreakEven,
  useAnalyticsView,
} from "@/hooks/useAnalyticsView";
import { useJournal } from "@/journals/useJournal";
import { filterTrades, formatDateLabel, formatPercent, formatValue, getRangeBounds, RANGE_OPTIONS } from "@/lib/analytics";
import { BREAKDOWN_FIELDS, buildBreakdown, customBreakdownFields } from "@/lib/breakdown";
import { useTradeCustomFields } from "@/hooks/useTradeCustomFields";
import { getUserTimezone, zonedDate } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import DatePicker from "@/components/ui/date-picker";
import SelectField from "@/components/ui/select-field";
import AnalyticsCard, { CardHeading, SegmentedControl } from "@/components/analytics/AnalyticsCard";
import { NetCell, SortHeader } from "@/components/analytics/BreakdownCard";
import BreakEvenSwitch from "@/components/analytics/BreakEvenSwitch";

// Groups with fewer closed trades than this are faded: too few to lean on.
const SMALL_SAMPLE = 20;
const COLUMNS = [
  { key: "name", label: "Category", align: "left" },
  { key: "n", label: "Trades", align: "right" },
  { key: "winRate", label: "Win rate", align: "right" },
  { key: "avgWin", label: "Avg win", align: "right" },
  { key: "avgLoss", label: "Avg loss", align: "right" },
  { key: "mean", label: "Expectancy", align: "right" },
  { key: "total", label: "Net R", align: "right" },
];

const r = (value) => (value === null || value === undefined ? "\u2014" : formatValue(value, "R"));
const tone = (value) => (value > 0 ? "text-profit" : value < 0 ? "text-loss" : "text-ink-secondary");

function compare(a, b, key) {
  if (key === "name") return String(a.name).localeCompare(String(b.name));
  const left = a[key], right = b[key];
  if (left === null || left === undefined) return right === null || right === undefined ? 0 : -1;
  if (right === null || right === undefined) return 1;
  return left - right;
}

function Row({ row, unit, maxAbs, diverging, total = false }) {
  useLanguage();
  const small = !total && row.n < SMALL_SAMPLE;
  const cell = "px-3 py-3.5 text-right text-[12px] tabular-nums";
  return (
    <tr
      className={cn(
        "group transition-colors",
        "border-t border-hairline",
        !total && "hover:bg-surface-raised",
      )}
      data-small-sample={small || undefined}
      title={small ? t("Fewer than 20 trades, so read this row with care.") : undefined}
    >
      <th
        scope="row"
        className={cn(
          "sticky left-0 z-[1] bg-surface-card px-3 py-3.5 text-left font-normal transition-colors",
          !total && "group-hover:bg-surface-raised",
        )}
      >
        <span
          className={cn(
            "block max-w-[180px] truncate text-[13px]",
            total ? "font-medium text-ink-secondary" : row.untagged ? "text-ink-secondary" : "font-medium text-ink",
            small && "opacity-60",
          )}
        >
          {t(row.name)}
        </span>
      </th>
      <td className={cn(cell, total ? "text-ink-secondary" : "text-ink-muted", small && "opacity-60")}>{row.n}</td>
      <td className={cn(cell, total ? "text-ink-secondary" : "text-ink-muted", small && "opacity-60")}>{formatPercent(row.shownWinRate)}</td>
      <td className={cn(cell, "text-ink-secondary", small && "opacity-60")}>{r(row.avgWin)}</td>
      <td className={cn(cell, "text-ink-secondary", small && "opacity-60")}>{r(row.avgLoss)}</td>
      <td className={cn(cell, tone(row.mean), small && "opacity-60")}>{r(row.mean)}</td>
      <td className={cn("py-3 pl-3 pr-3", small && "opacity-60")}>
        <div role="img" aria-label={`${t(row.name)}: ${r(row.total)} net, ${r(row.mean)} per trade, ${row.n} trades`}>
          <NetCell value={row.total} maxAbs={maxAbs} unit={unit} diverging={diverging} barTop={total} />
        </div>
      </td>
    </tr>
  );
}

function RangeControl({ range, customRange }) {
  useLanguage();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <SegmentedControl
        label={t("Date range")}
        className="analytics-date-range flex w-full max-w-full min-[640px]:inline-flex min-[640px]:w-auto"
        options={RANGE_OPTIONS}
        value={range}
        onChange={setAnalyticsRange}
      />
      {range === "CUSTOM" && (
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDays aria-hidden="true" className="size-4 text-ink-muted" />
          <label className="text-[11px] text-ink-muted" htmlFor="breakdown-start">{t("From")}</label>
          <DatePicker id="breakdown-start" label={t("From")} max={customRange.end} value={customRange.start}
            onChange={(start) => setAnalyticsCustomRange({ ...customRange, start })} />
          <label className="text-[11px] text-ink-muted" htmlFor="breakdown-end">{t("to")}</label>
          <DatePicker id="breakdown-end" label={t("to")} min={customRange.start} value={customRange.end}
            onChange={(end) => setAnalyticsCustomRange({ ...customRange, end })} />
        </div>
      )}
    </div>
  );
}

export default function BreakdownTab({ journal, active, syntheticEnabled }) {
  useLanguage();
  const auth = useAuth();
  const timezone = auth?.user?.timezone || getUserTimezone();
  const [now] = useState(() => Date.now());
  const { analyticsVersion } = useJournal();
  const { range, customRange, includeBreakEven } = useAnalyticsView();
  const [field, setField] = useState("setup");
  const [sort, setSort] = useState({ key: "total", dir: "desc" });
  const [expanded, setExpanded] = useState(false);

  const query = useCallback(() => fetchHubTrades(journal.id, { years: [] }), [journal.id]);
  const { data, loading, error, refetch } = useAsyncQuery(query, [journal.id, analyticsVersion], {
    enabled: active && !!journal.id,
    retainOnDisable: true,
  });
  const filtered = useMemo(
    () => filterTrades(data ?? [], { range, customRange, now: zonedDate(now, timezone) }),
    [data, range, customRange, now, timezone],
  );
  const customFields = useTradeCustomFields(journal.id, { enabled: active });
  const attributes = useMemo(() => [...BREAKDOWN_FIELDS, ...customBreakdownFields(customFields.fields)], [customFields.fields]);
  const definition = attributes.find(([id]) => id === field)?.[2] ?? null;
  const { rows, excluded, unassigned, overall } = useMemo(
    () => buildBreakdown(filtered, field, journal, definition),
    [filtered, field, journal, definition],
  );

  const withWinRate = (row) => row && { ...row, shownWinRate: includeBreakEven ? row.winRate : row.decidedWinRate };
  const sorted = rows.map(withWinRate).sort((a, b) => {
    const key = sort.key === "winRate" ? "shownWinRate" : sort.key;
    const result = compare(a, b, key);
    return sort.dir === "asc" ? result : -result;
  });
  // The untagged row is the baseline, so it sits just above the total.
  const tagged = sorted.filter((row) => !row.untagged);
  const untagged = sorted.filter((row) => row.untagged);
  const visible = [...(expanded ? tagged : tagged.slice(0, 12)), ...untagged];
  const maxAbs = Math.max(0, ...rows.map((row) => Math.abs(row.total)), Math.abs(overall?.total ?? 0));
  const diverging = rows.some((row) => row.total < 0) || (overall?.total ?? 0) < 0;
  const fieldLabel = (attributes.find(([id]) => id === field) ?? BREAKDOWN_FIELDS[0])[1];
  const multi = field === "emotions" || field === "mistakes" || definition?.field_type === "multiselect";
  const bounds = getRangeBounds(range, customRange, zonedDate(now, timezone));
  const rangeLabel = range === "ALL" ? t("All time") : `${formatDateLabel(bounds.start, "MMM d, yyyy")} \u2013 ${formatDateLabel(bounds.end, "MMM d, yyyy")}`;

  function handleSort(key) {
    setSort((current) => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }));
  }

  return (
    <div className="analytics-page space-y-5 min-[900px]:space-y-6" data-testid="breakdown">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-medium leading-8 tracking-tight text-ink">{t("Breakdown")}</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-5 text-ink-muted">{t("Compare results across your trade conditions.")}</p>
        </div>
        {syntheticEnabled && (
          <span className="rounded-full border border-amber-400/20 bg-amber-400/5 px-3 py-1.5 text-[12px] text-amber-300">{t("Includes synthetic trades")}</span>
        )}
      </div>

      <div className="analytics-filters rounded-xl border border-hairline bg-surface-card p-4 min-[900px]:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-start gap-3">
            <div className="w-full min-[640px]:w-[220px]">
              <SelectField
                id="breakdown-attribute"
                label={t("Breakdown attribute")}
                value={field}
                onValueChange={(value) => { setField(value); setExpanded(false); }}
                options={attributes.map(([value, label]) => ({ value, label }))}
                translateOptions
                allowClear={false}
                className="h-9 border-hairline bg-surface-card text-ink hover:border-hairline-strong"
              />
            </div>
            <RangeControl range={range} customRange={customRange} />
          </div>
          <BreakEvenSwitch checked={includeBreakEven} onChange={() => setIncludeBreakEven(!includeBreakEven)} />
        </div>
      </div>

      {loading ? (
        <p role="status" className="py-12 text-center text-[13px] text-ink-muted">{t("Loading trade breakdown…")}</p>
      ) : error ? (
        <div role="alert" className="space-y-3 text-[13px] text-loss">
          <p>{error}</p>
          <Button variant="outline" onClick={refetch}>{t("Retry")}</Button>
        </div>
      ) : !rows.length ? (
        <div className="rounded-xl border border-dashed border-hairline px-6 py-12 text-center">
          <h3 className="text-[14px] font-medium text-ink">{t("No comparable trades yet")}</h3>
          <p className="mt-2 text-[12px] text-ink-muted">{t("Try a longer date range, or log closed trades with this attribute.")}</p>
        </div>
      ) : (
        <AnalyticsCard>
          <CardHeading
            title={`${t("By")} ${t(fieldLabel).toLowerCase()}`}
            detail={`${rangeLabel} \u00b7 ${t("Sort any column. 1R is the amount risked on a trade.")}`}
          />
          <div className="overflow-x-auto px-1 pb-2 pt-4 min-[900px]:px-3 min-[900px]:pb-3">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr>
                  {COLUMNS.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={sort.key === column.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                      className={cn(
                        "px-3 pb-3 font-normal",
                        column.align === "right" ? "text-right" : "sticky left-0 z-[1] bg-surface-card text-left",
                        column.key === "total" && "w-[220px]",
                      )}
                    >
                      <SortHeader
                        column={column.key === "name" ? { ...column, label: fieldLabel } : column}
                        sort={sort}
                        onSort={handleSort}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <Row key={row.name} row={row} unit="R" maxAbs={maxAbs} diverging={diverging} />
                ))}
                {overall && (
                  <Row total row={{ ...withWinRate(overall), name: "All closed trades" }} unit="R" maxAbs={maxAbs} diverging={diverging} />
                )}
              </tbody>
            </table>
          </div>
          {tagged.length > 12 && (
            <div className="border-t border-hairline px-4 py-2">
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="text-[12px] text-ink-muted outline-none transition-colors hover:text-ink-secondary focus-visible:ring-2 focus-visible:ring-white/20"
              >
                {expanded ? t("Show top 12") : `${t("Show all")} (${tagged.length})`}
              </button>
            </div>
          )}
          <p className="border-t border-hairline px-4 py-3 text-[11px] leading-5 text-ink-muted min-[900px]:px-5">
            {visible.some((row) => row.n < SMALL_SAMPLE) && t("Faded rows have fewer than 20 trades, so read them with care.")}
            {multi && ` ${t("A trade with several tags counts once in each, so rows overlap and don't add up to the total.")}`}
            {excluded > 0 && ` ${excluded} ${t("open or unmeasured trades left out.")}`}
            {unassigned > 0 && ` ${unassigned} ${t("without this attribute left out.")}`}
          </p>
        </AnalyticsCard>
      )}
    </div>
  );
}
