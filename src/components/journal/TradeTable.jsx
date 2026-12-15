import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Columns3 } from "lucide-react";
import { formatDate } from "@/lib/formatters";
import { deriveStatus } from "@/lib/deriveStatus";
import { tradeAmount, riskDisplayAmount, formatValue } from "@/lib/analytics";
import { zonedDate } from "@/lib/timezone";
import { useAuth } from "@/auth/useAuth";
import AssetLabel from "./AssetLabel";

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS = [
  { id: "asset", label: "Asset", sortKey: "asset" },
  { id: "entryDate", label: "Entry", sortKey: "date" },
  { id: "exitDate", label: "Exit", sortKey: null },
  { id: "side", label: "Side", sortKey: null },
  { id: "oppTf", label: "Opp. TF", sortKey: null },
  { id: "entryTf", label: "Entry TF", sortKey: null },
  { id: "trend", label: "Trend", sortKey: null },
  { id: "riskPercent", label: "Risk %", sortKey: null },
  { id: "pnl", label: "PnL", sortKey: "r" },
  { id: "status", label: "Status", sortKey: null },
  { id: "commission", label: "Commission", sortKey: null },
  { id: "swap", label: "Swap", sortKey: null },
];

const DEFAULT_VISIBLE = {
  asset: true,
  entryDate: true,
  exitDate: true,
  side: true,
  oppTf: false,
  entryTf: false,
  trend: false,
  riskPercent: true,
  pnl: true,
  status: true,
  commission: false,
  swap: false,
};

function readCols(journalId) {
  if (!journalId) return DEFAULT_VISIBLE;
  try {
    const raw = localStorage.getItem(`journal_columns_${journalId}`);
    return raw ? { ...DEFAULT_VISIBLE, ...JSON.parse(raw) } : DEFAULT_VISIBLE;
  } catch {
    return DEFAULT_VISIBLE;
  }
}

function writeCols(journalId, cols) {
  if (!journalId) return;
  try {
    localStorage.setItem(`journal_columns_${journalId}`, JSON.stringify(cols));
  } catch {
    /* Storage may be disabled. */
  }
}

// ─── Style maps ───────────────────────────────────────────────────────────────

const STATUS_STYLE = {
  WIN: { bg: "bg-emerald-500/15", text: "text-emerald-400", ring: "ring-emerald-500/20" },
  LOSS: { bg: "bg-red-500/15", text: "text-red-400", ring: "ring-red-500/20" },
  BE: { bg: "bg-zinc-700/40", text: "text-zinc-400", ring: "ring-zinc-600/20" },
  OPEN: { bg: "bg-amber-500/15", text: "text-amber-400", ring: "ring-amber-500/20" },
};

const SIDE_STYLE = {
  BUY: "bg-emerald-500/10 text-emerald-400",
  SELL: "bg-red-500/10 text-red-400",
};

// ─── Cell helpers ─────────────────────────────────────────────────────────────

function Dash() {
  useLanguage();
  return <span className="text-zinc-600">—</span>;
}

function StatusBadge({ status }) {
  useLanguage();
  const c = STATUS_STYLE[status] ?? STATUS_STYLE.BE;
  const label = status === "BE" ? "B/E" : status;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${c.bg} ${c.text} ${c.ring}`}
    >
      {t(label)}
    </span>
  );
}

function SidePill({ side }) {
  useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${SIDE_STYLE[side] ?? ""}`}
    >
      {t(side)}
    </span>
  );
}

function PnlCell({ pnlR, status, unit }) {
  useLanguage();
  if (status === "OPEN") return <span className="text-xs font-medium text-amber-400">{t("Open")}</span>;
  if (pnlR == null) return <Dash />;
  const r = parseFloat(pnlR);
  const color = r > 0 ? "text-emerald-400" : r < 0 ? "text-red-400" : "text-zinc-400";
  return (
    <span className={`tabular-nums font-bold text-sm ${color}`}>{formatValue(pnlR, unit)}</span>
  );
}

// Shows date on first line, HH:MM on second line
function DateTimeCell({ iso, openLabel }) {
  useLanguage();
  if (!iso) {
    return openLabel ? <span className="text-xs text-amber-400/70">{openLabel}</span> : <Dash />;
  }
  const d = zonedDate(iso);
  const date = formatDate(d.toISOString().slice(0, 10));
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return (
    <div className="whitespace-nowrap">
      <div className="text-xs text-zinc-400">{date}</div>
      <div className="text-[10px] tabular-nums text-zinc-600">{time}</div>
    </div>
  );
}

// ─── Column visibility picker ─────────────────────────────────────────────────

function ColPicker({ visibleCols, onToggle }) {
  useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function down(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 rounded px-2 py-1 text-xs transition-colors ${
          open
            ? "bg-zinc-800 text-zinc-200"
            : "text-zinc-500 hover:bg-zinc-800/60 hover:text-zinc-300"
        }`}
      >
        <Columns3 className="size-3.5" />{t("Columns")}</button>

      {open && (
        <div className="absolute right-0 top-7 z-50 w-44 rounded-md border border-zinc-800 bg-zinc-900 shadow-2xl">
          <p className="border-b border-zinc-800/60 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">{t("Visible columns")}</p>
          <div className="max-h-64 overflow-y-auto py-1">
            {COLUMNS.map((col) => (
              <label
                key={col.id}
                className="flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-sm hover:bg-zinc-800"
              >
                <input
                  type="checkbox"
                  checked={visibleCols[col.id] ?? false}
                  onChange={() => onToggle(col.id)}
                  className="size-3.5 accent-emerald-500"
                />
                <span className="text-zinc-300">{t(col.label)}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

function Th({ label, sortKey: sk, sortField, sortDir, onSort, className = "" }) {
  useLanguage();
  const sortable = !!sk;
  const active = sortable && sortField === sk;
  return (
    <th
      onClick={() => sortable && onSort(sk)}
      tabIndex={sortable ? 0 : undefined}
      aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
      onKeyDown={(event) => {
        if (sortable && ["Enter", " "].includes(event.key)) {
          event.preventDefault();
          onSort(sk);
        }
      }}
      className={`px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-wider text-zinc-500 ${
        sortable ? "cursor-pointer select-none transition-colors hover:text-zinc-300" : ""
      } ${className}`}
    >
      {t(label)}
      {sortable && (
        <span className={`ml-1 ${active ? "text-zinc-300" : "text-zinc-700"}`}>
          {active ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
        </span>
      )}
    </th>
  );
}

export default memo(function TradeTable({
  trades = [],
  breakEvenMethod = "ratio",
  onRowClick,
  journalId,
  sort,
  onSort,
  displayUnit = "R",
  showJournal = false,
}) {
  useLanguage();
  useAuth(); // Subscribe to account timezone changes even when table props stay stable.
  const [localSortField, setSortField] = useState("date");
  const [localSortDir, setSortDir] = useState("desc");
  const [visibleCols, setVisibleCols] = useState(() => readCols(journalId));

  const sortField = sort?.field ?? localSortField;
  const sortDir = sort?.dir ?? localSortDir;

  function toggleCol(id) {
    setVisibleCols((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeCols(journalId, next);
      return next;
    });
  }

  function handleSort(key) {
    if (onSort) {
      onSort(key);
      return;
    }
    if (sortField === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(key);
      setSortDir("desc");
    }
  }

  const enriched = useMemo(
    () =>
      trades.map((t) => ({
        ...t,
        _status: t.effective_status ?? deriveStatus(t, breakEvenMethod),
      })),
    [trades, breakEvenMethod],
  );

  const sorted = useMemo(
    () =>
      onSort
        ? enriched
        : [...enriched].sort((a, b) => {
            let va, vb;
            if (sortField === "date") {
              va = a.entry_datetime ?? "";
              vb = b.entry_datetime ?? "";
            } else if (sortField === "r") {
              va = a.pnl_r == null ? -Infinity : parseFloat(a.pnl_r);
              vb = b.pnl_r == null ? -Infinity : parseFloat(b.pnl_r);
            } else {
              va = (
                typeof a.asset === "object" ? (a.asset?.symbol ?? "") : (a.asset ?? "")
              ).toLowerCase();
              vb = (
                typeof b.asset === "object" ? (b.asset?.symbol ?? "") : (b.asset ?? "")
              ).toLowerCase();
            }
            if (va < vb) return sortDir === "asc" ? -1 : 1;
            if (va > vb) return sortDir === "asc" ? 1 : -1;
            return 0;
          }),
    [enriched, sortField, sortDir, onSort],
  );

  const v = visibleCols;

  return (
    <div className="nx-table [overflow:clip]">
      {/* Column picker toolbar */}
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
        <span className="nx-eyebrow !text-muted-foreground">{t("Trade ledger")}</span>
        <ColPicker visibleCols={v} onToggle={toggleCol} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60 bg-zinc-900/95 backdrop-blur-sm">
              {showJournal && <th className="px-3 py-2 text-left text-xs">{t("Journal")} / {t("Type")}</th>}
              {v.asset && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="asset"
                  label={t("Asset")}
                  sortKey="asset"
                />
              )}
              {v.entryDate && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="entryDate"
                  label={t("Entry")}
                  sortKey="date"
                />
              )}
              {v.exitDate && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="exitDate"
                  label={t("Exit")}
                />
              )}
              {v.side && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="side"
                  label={t("Side")}
                />
              )}
              {v.oppTf && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="oppTf"
                  label={t("Opp. TF")}
                />
              )}
              {v.entryTf && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="entryTf"
                  label={t("Entry TF")}
                />
              )}
              {v.trend && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="trend"
                  label={t("Trend")}
                />
              )}
              {v.riskPercent && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="riskPercent"
                  label={`Risk (${displayUnit === "USD" ? "$" : displayUnit === "PCT" ? "%" : "R"})`}
                />
              )}
              {v.pnl && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="pnl"
                  label={`PnL (${displayUnit === "USD" ? "$" : displayUnit === "PCT" ? "%" : "R"})`}
                  sortKey="r"
                  className="text-right"
                />
              )}
              {v.status && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="status"
                  label={t("Status")}
                />
              )}
              {v.commission && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="commission"
                  label={t("Commission")}
                />
              )}
              {v.swap && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="swap"
                  label="Swap"
                />
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/30">
            {sorted.map((trade) => (
              <tr
                key={trade.id}
                tabIndex={0}
                aria-label={`Open trade ${trade.id}`}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onRowClick?.(trade);
                  }
                }}
                onClick={() => onRowClick?.(trade)}
                className="cursor-pointer transition-colors duration-100 hover:bg-zinc-800/50"
              >
                {showJournal && <td className="px-3 py-3 text-xs"><span className="block font-medium">{trade.journal?.name}</span><span className="text-muted-foreground">{t(trade.journal?.journal_type === "backtest" ? "Backtesting" : "Trading")}</span></td>}
                {v.asset && (
                  <td className="px-3 py-3.5 text-sm font-semibold text-zinc-100">
                    <AssetLabel asset={trade.asset} />
                  </td>
                )}
                {v.entryDate && (
                  <td className="px-3 py-3.5">
                    <DateTimeCell iso={trade.entry_datetime} />
                  </td>
                )}
                {v.exitDate && (
                  <td className="px-3 py-3.5">
                    <DateTimeCell iso={trade.exit_datetime} openLabel="Open" />
                  </td>
                )}
                {v.side && (
                  <td className="px-3 py-3.5">
                    <SidePill side={trade.side} />
                  </td>
                )}
                {v.oppTf && (
                  <td className="px-3 py-3.5 text-xs text-zinc-400">
                    {trade.opportunity_timeframe ?? <Dash />}
                  </td>
                )}
                {v.entryTf && (
                  <td className="px-3 py-3.5 text-xs text-zinc-400">
                    {trade.entry_timeframe ?? <Dash />}
                  </td>
                )}
                {v.trend && (
                  <td className="px-3 py-3.5 text-xs text-zinc-400">
                    {trade.trend_direction ?? <Dash />}
                  </td>
                )}
                {v.riskPercent && (
                  <td className="px-3 py-3.5 text-xs tabular-nums text-zinc-400">
                    {formatValue(riskDisplayAmount(trade, displayUnit), displayUnit, {
                      signed: false,
                    })}
                  </td>
                )}
                {v.pnl && (
                  <td className="px-3 py-3.5 text-right">
                    <PnlCell
                      pnlR={showJournal ? (trade.pnl_r == null ? null : Number(trade.pnl_r)) : tradeAmount(trade, displayUnit)}
                      status={trade._status}
                      unit={displayUnit}
                    />
                  </td>
                )}
                {v.status && (
                  <td className="px-3 py-3.5">
                    <StatusBadge status={trade._status} />
                  </td>
                )}
                {v.commission && (
                  <td className="px-3 py-3.5 text-xs tabular-nums text-zinc-400">
                    {showJournal ? `${trade.journal?.currency} ${trade.commission ?? "—"}` : `$${trade.commission ?? "0.00"}`}
                  </td>
                )}
                {v.swap && (
                  <td className="px-3 py-3.5 text-xs tabular-nums text-zinc-400">
                    {showJournal ? `${trade.journal?.currency} ${trade.swap ?? "—"}` : `$${trade.swap ?? "0.00"}`}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
