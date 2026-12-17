import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { memo, useMemo, useState } from "react";
import { Check, Columns3 } from "lucide-react";
import { formatDate } from "@/lib/formatters";
import { deriveStatus } from "@/lib/deriveStatus";
import { tradeAmount, riskDisplayAmount, formatValue } from "@/lib/analytics";
import { zonedDate } from "@/lib/timezone";
import { useAuth } from "@/auth/useAuth";
import AssetLabel from "./AssetLabel";
import { useEntryFieldPreferences } from "@/hooks/useEntryFieldPreferences";
import { useOptionAppearance } from "@/hooks/useOptionAppearance";
import { useTradeCustomFields } from "@/hooks/useTradeCustomFields";
import { isExitReasonField, sideFieldDirection } from "@/lib/tradeCustomFields";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS = [
  { id: "asset", label: "Asset", sortKey: "asset" },
  { id: "entryDate", field: "entry_datetime", label: "Entry date/time", sortKey: "date" },
  { id: "exitDate", field: "exit_datetime", label: "Exit date/time", sortKey: null },
  { id: "side", label: "Side", sortKey: null },
  { id: "oppTf", field: "opportunity_timeframe", label: "Opportunity TF", sortKey: null },
  { id: "entryTf", field: "entry_timeframe", label: "Entry TF", sortKey: null },
  { id: "trend", field: "trend_direction", label: "Trend", sortKey: null },
  { id: "riskPercent", field: "risk_percent", label: "Risk", sortKey: null },
  { id: "pnl", field: "pnl_r", label: "PnL", sortKey: "r" },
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

function StatusBadge({ status, label: customLabel }) {
  useLanguage();
  const c = STATUS_STYLE[status] ?? STATUS_STYLE.BE;
  const label = customLabel || status;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${c.bg} ${c.text} ${c.ring}`}
    >
      {label}
    </span>
  );
}

function SidePill({ side, label }) {
  useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${SIDE_STYLE[side] ?? ""}`}
    >
      {label ?? side}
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

function ColPicker({ columns, visibleCols, onToggle, onOpen }) {
  useLanguage();
  return <Popover onOpenChange={open => open && onOpen?.()}>
    <PopoverTrigger asChild>
      <button type="button" className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
        <Columns3 className="size-3.5" />{t("Columns")}
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" collisionPadding={12} className="w-64 max-w-[calc(100vw-24px)] rounded-xl border-border bg-background p-1.5 text-foreground shadow-xl" aria-label={t("Visible columns")}>
      <div className="flex items-center gap-2 border-b border-border px-2.5 pb-3 pt-2 text-xs font-medium text-muted-foreground">
        <Columns3 className="size-3.5" />{t("Visible columns")}
      </div>
      <div className="max-h-[min(60vh,360px)] space-y-0.5 overflow-y-auto py-1.5">
        {columns.map((col,index) => <div key={col.id}>
          {col.id.startsWith('custom:') && !columns[index-1]?.id.startsWith('custom:') && <p className="px-2.5 pb-1 pt-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{t("Custom fields")}</p>}
          <button type="button" role="checkbox" aria-checked={visibleCols[col.id] ?? false} onClick={() => onToggle(col.id)}
            className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left text-[12px] transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${visibleCols[col.id] ? "bg-primary/5" : "text-muted-foreground"}`}>
            <span className="min-w-0 flex-1 break-words">{col.label}</span>
            <span aria-hidden="true" className={`flex size-4 shrink-0 items-center justify-center rounded border ${visibleCols[col.id] ? "border-primary/30 bg-primary/15 text-primary" : "border-border"}`}>
              {visibleCols[col.id] && <Check className="size-3" />}
            </span>
          </button>
        </div>)}
      </div>
    </PopoverContent>
  </Popover>;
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
      {label}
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
  totalCount,
  updating = false,
}) {
  useLanguage();
  useAuth(); // Subscribe to account timezone changes even when table props stay stable.
  const preferences = useEntryFieldPreferences(journalId);
  const {metadata:sideAppearance}=useOptionAppearance("trade-side");
  const {metadata:statusAppearance}=useOptionAppearance("trade-status");
  const definitions = useTradeCustomFields(journalId, {enabled: !!journalId && !showJournal});
  const extraFields = [
    {id:"exitReason", label:t("Exit reason"), definition:definitions.fields.find(isExitReasonField)},
    ...[ ["reference_timeframe","Reference TF"], ["trade_score","Trade score"], ["session","Session"], ["setup","Setup"], ["emotions","Emotion"], ["mistakes","Mistake"] ].map(([id,label])=>({id,field:id,label:preferences.label(id,t(label))})),
    ...definitions.fields.filter(field=>!isExitReasonField(field)&&!sideFieldDirection(field)).map(field=>({id:`custom:${field.id}`,label:field.label,definition:field})),
  ];
  const columns = [...COLUMNS.map(col=>({...col,label:preferences.label(col.field??col.id,t(col.label))})), ...extraFields];
  const labelFor = id => columns.find(col=>col.id===id)?.label;
  function fieldValue(trade,col) {
    const value=col.definition?trade.custom_fields?.[String(col.definition.id)]:col.id==='exitReason'?null:trade[col.field];
    if(value===null||value===undefined||value==='')return <Dash />;
    if(typeof value==='boolean')return t(value?'Yes':'No');
    if(Array.isArray(value))return value.map(item=>typeof item==='object'?item.label??item.name??'':item).join(', ')||<Dash />;
    return typeof value==='object'?value.label??value.name??<Dash />:String(value);
  }
  function sideLabel(trade) {
    const field=definitions.fields.find(field=>sideFieldDirection(field)===trade.side);
    const value=(field&&trade.custom_fields?.[String(field.id)])||trade.side;
    return sideAppearance[String(value)]?.label||value;
  }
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
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="nx-eyebrow !text-muted-foreground">{t("Trade ledger")}</span>
          {totalCount != null && <span className="text-xs text-muted-foreground" aria-live="polite">{updating ? t("Updating...") : `${totalCount} ${t(totalCount===1?"trade":"trades")}`}</span>}
        </div>
        <ColPicker columns={columns} visibleCols={v} onToggle={toggleCol} onOpen={showJournal ? undefined : definitions.refetch} />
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
                  label={labelFor("asset")}
                  sortKey="asset"
                />
              )}
              {v.entryDate && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="entryDate"
                  label={labelFor("entryDate")}
                  sortKey="date"
                />
              )}
              {v.exitDate && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="exitDate"
                  label={labelFor("exitDate")}
                />
              )}
              {v.side && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="side"
                  label={labelFor("side")}
                />
              )}
              {v.oppTf && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="oppTf"
                  label={labelFor("oppTf")}
                />
              )}
              {v.entryTf && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="entryTf"
                  label={labelFor("entryTf")}
                />
              )}
              {v.trend && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="trend"
                  label={labelFor("trend")}
                />
              )}
              {v.riskPercent && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="riskPercent"
                  label={`${labelFor("riskPercent")} (${displayUnit === "USD" ? "$" : displayUnit === "PCT" ? "%" : "R"})`}
                />
              )}
              {v.pnl && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="pnl"
                  label={`${labelFor("pnl")} (${displayUnit === "USD" ? "$" : displayUnit === "PCT" ? "%" : "R"})`}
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
                  label={labelFor("status")}
                />
              )}
              {v.commission && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="commission"
                  label={labelFor("commission")}
                />
              )}
              {v.swap && (
                <Th
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                  colId="swap"
                  label={labelFor("swap")}
                />
              )}
              {extraFields.filter(col=>v[col.id]).map(col=><Th key={col.id} label={col.label} />)}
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
                    <SidePill side={trade.side} label={sideLabel(trade)} />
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
                    <StatusBadge status={trade._status} label={statusAppearance[trade._status]?.label} />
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
                {extraFields.filter(col=>v[col.id]).map(col=><td key={col.id} className="max-w-64 px-3 py-3.5 text-xs text-muted-foreground"><span className="line-clamp-3">{fieldValue(trade,col)}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
