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
import { fields as ENTRY_FIELDS, useEntryFieldPreferences } from "@/hooks/useEntryFieldPreferences";
import { useEntryFieldOrder } from "@/hooks/useEntryFieldOrder";
import { useOptionAppearance } from "@/hooks/useOptionAppearance";
import { useTradeCustomFields } from "@/hooks/useTradeCustomFields";
import { findRoleField, isExitReasonField, optionLabel, sideFieldDirection, sideRole, computeFormula, formatCustomValue } from "@/lib/tradeCustomFields";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

// ─── Column definitions ───────────────────────────────────────────────────────

// Stable IDs preserve existing visibility choices while the dialog registry supplies fields.
const COLUMN_IDS = {entry_datetime:"entryDate",exit_datetime:"exitDate",opportunity_timeframe:"oppTf",entry_timeframe:"entryTf",trend_direction:"trend",risk_percent:"riskPercent",pnl_r:"pnl"};
const SORT_KEYS = {asset:"asset",entry_datetime:"date",pnl_r:"r"};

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
  const label = customLabel || (status === "UNKNOWN" ? t("Closed") : status);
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

function DateText({ iso }) {
  if (!iso) return null;
  const d = zonedDate(iso);
  return <>{formatDate(d.toISOString().slice(0, 10))} {String(d.getHours()).padStart(2, "0")}:{String(d.getMinutes()).padStart(2, "0")}</>;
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
    <PopoverContent align="end" collisionPadding={12} className="w-64 max-w-[calc(100vw-24px)] rounded-xl border-border bg-popover p-1.5 text-foreground shadow-xl" aria-label={t("Visible columns")}>
      <div className="flex items-center gap-2 border-b border-border px-2.5 pb-3 pt-2 text-xs font-medium text-muted-foreground">
        <Columns3 className="size-3.5" />{t("Visible columns")}
      </div>
      <div className="max-h-[min(60vh,360px)] space-y-0.5 overflow-y-auto py-1.5">
        {columns.map((col,index) => <div key={col.id}>
          {col.id.startsWith('custom:') && !columns[index-1]?.id.startsWith('custom:') && <p className="px-2.5 pb-1 pt-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{t("Custom fields")}</p>}
          <button type="button" role="checkbox" aria-checked={visibleCols[col.id] ?? false} onClick={() => onToggle(col.id)}
            className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left text-[12px] transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${visibleCols[col.id] ? "text-foreground" : "text-muted-foreground"}`}>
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
  fieldsVersion = 0,
}) {
  useLanguage();
  useAuth(); // Subscribe to account timezone changes even when table props stay stable.
  const preferences = useEntryFieldPreferences(journalId);
  const {metadata:sideAppearance}=useOptionAppearance("trade-side");
  const {metadata:statusAppearance}=useOptionAppearance("trade-status");
  const {metadata:properties}=useOptionAppearance("__properties__");
  const {order:fieldOrder}=useEntryFieldOrder();
  const definitions = useTradeCustomFields(journalId, {enabled: !!journalId && !showJournal, version: fieldsVersion});
  const exitReasonDefinition = findRoleField(definitions.fields,'exit_reason');
  const allColumns = [
    ...Object.values(ENTRY_FIELDS).flat().filter(([field])=>field!=="trade-exit-reason").map(([field,label])=>({id:COLUMN_IDS[field]??field,propertyId:field,field,label:preferences.label(field,t(label)),sortKey:SORT_KEYS[field]})),
    {id:"status",propertyId:"status",label:t("Status")},
    {id:"exitReason",propertyId:"trade-exit-reason",field:"trade-exit-reason",label:exitReasonDefinition?.role?exitReasonDefinition.label:t("Exit reason"),definition:exitReasonDefinition},
    ...definitions.fields.filter(field=>!isExitReasonField(field)&&!sideFieldDirection(field)).map(field=>({id:`custom:${field.id}`,propertyId:`custom-${field.id}`,label:field.label,definition:field})),
  ];
  const columns = allColumns.filter(col=>!properties[col.propertyId]?.hidden&&(!col.field||preferences.visible(col.field)))
    .map(col=>({...col,label:properties[col.propertyId]?.label?.trim()||col.label}))
    .sort((a,b)=>{const ai=fieldOrder.indexOf(a.propertyId),bi=fieldOrder.indexOf(b.propertyId);return (ai<0?Infinity:ai)-(bi<0?Infinity:bi);});
  function fieldValue(trade,col) {
    const definition=col.definition;
    // Custom values read as their type shows them; formulas are worked out from the trade.
    const value=definition?(definition.field_type==='formula'?formatCustomValue(definition,computeFormula(definition,trade,definitions.fields)):['select','text'].includes(definition.field_type)?optionLabel(definition,trade.custom_fields?.[String(definition.id)]):definition.field_type==='boolean'?trade.custom_fields?.[String(definition.id)]:formatCustomValue(definition,trade.custom_fields?.[String(definition.id)])):col.id==='exitReason'?null:trade[col.field];
    if(value===null||value===undefined||value==='')return <Dash />;
    if(typeof value==='boolean')return t(value?'Yes':'No');
    if(Array.isArray(value))return value.map(item=>typeof item==='object'?item.label??item.name??'':item).join(', ')||<Dash />;
    return typeof value==='object'?value.label??value.name??<Dash />:String(value);
  }
  function sideLabel(trade) {
    const field=findRoleField(definitions.fields,sideRole(trade.side));
    const value=(field&&optionLabel(field,trade.custom_fields?.[String(field.id)]))||trade.side;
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
  const shownColumns=columns.filter(col=>v[col.id]);
  const unitLabel=displayUnit==="USD"?"$":displayUnit==="PCT"?"%":"R";
  function renderCell(trade,col) {
    switch(col.id) {
      case "asset": return <AssetLabel asset={trade.asset}/>;
      case "entryDate": return <DateTimeCell iso={trade.entry_datetime}/>;
      case "exitDate": return <DateTimeCell iso={trade.exit_datetime} openLabel={trade._status==="OPEN"?t("Open"):undefined}/>;
      case "side": return <SidePill side={trade.side} label={sideLabel(trade)}/>;
      case "riskPercent": return formatValue(riskDisplayAmount(trade,displayUnit),displayUnit,{signed:false});
      case "pnl": {
        // A PnL known only in money is shown in money when the chosen unit needs the risk.
        if (trade.pnl_r == null && trade.pnl_amount != null) {
          const value = showJournal ? null : tradeAmount(trade, displayUnit);
          return value == null ? <PnlCell pnlR={Number(trade.pnl_amount)} status={trade._status} unit="USD"/> : <PnlCell pnlR={value} status={trade._status} unit={displayUnit}/>;
        }
        return <PnlCell pnlR={trade.pnl_r==null?null:showJournal?Number(trade.pnl_r):tradeAmount(trade,displayUnit)} status={trade._status} unit={displayUnit}/>;
      }
      case "status": return <StatusBadge status={trade._status} label={statusAppearance[trade._status]?.label}/>;
      case "commission": case "swap": return showJournal?`${trade.journal?.currency} ${trade[col.id]??"—"}`:`$${trade[col.id]??"0.00"}`;
      case "screenshots": return Array.isArray(trade.screenshots)?trade.screenshots.length:<Dash/>;
      default: return <span className="line-clamp-3">{fieldValue(trade,col)}</span>;
    }
  }

  return (
    <div className="nx-table [overflow:clip]">
      {/* Column picker toolbar */}
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="nx-eyebrow !text-muted-foreground">{t("Trade ledger")}</span>
          {totalCount != null && <span className="text-xs text-muted-foreground" aria-live="polite">{updating ? t("Updating...") : `${totalCount} ${t(totalCount===1?"trade":"trades")}`}</span>}
        </div>
        <div className={showJournal ? "hidden sm:block" : ""}><ColPicker columns={columns} visibleCols={v} onToggle={toggleCol} onOpen={showJournal ? undefined : definitions.refetch} /></div>
      </div>

      {showJournal && <ul className="divide-y divide-zinc-800/40 sm:hidden" aria-label={t("Trade ledger")}>
        {sorted.map(trade => <li key={trade.id}>
          <button type="button" aria-label={`Open trade ${trade.id}`} onClick={() => onRowClick?.(trade)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-zinc-800/40 focus-visible:bg-zinc-800/40 focus-visible:outline-none">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2"><span className="truncate text-sm font-semibold text-zinc-100"><AssetLabel asset={trade.asset}/></span>{renderCell(trade,{id:"side"})}</div>
              <p className="truncate text-[11px] text-zinc-500"><span className="text-zinc-400">{trade.journal?.name}</span> · <DateText iso={trade.entry_datetime}/></p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">{renderCell(trade,{id:"pnl"})}{renderCell(trade,{id:"status"})}</div>
          </button>
        </li>)}
      </ul>}
      <div className={showJournal ? "hidden overflow-x-auto sm:block" : "overflow-x-auto"}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800/60 bg-zinc-900/95 backdrop-blur-sm">
              {showJournal && <Th label={t("Journal")} />}
              {shownColumns.map(col=><Th key={col.id} sortField={sortField} sortDir={sortDir} onSort={handleSort} sortKey={col.sortKey}
                label={col.id==="pnl"||col.id==="riskPercent"?`${col.label} (${unitLabel})`:col.label} className={col.id==="pnl"?"text-right":""}/>)}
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
                {showJournal && <td className="max-w-48 px-3 py-3"><span className="block truncate text-xs font-medium text-zinc-200" title={trade.journal?.name}>{trade.journal?.name}</span><span className="text-[11px] text-zinc-500">{t(trade.journal?.journal_type === "backtest" ? "Backtesting" : "Trading")}</span></td>}
                {shownColumns.map(col=><td key={col.id} className={`max-w-64 px-3 py-3.5 ${col.id==="asset"?"text-sm font-semibold text-zinc-100":"text-xs text-zinc-400"} ${col.id==="pnl"?"text-right":""}`}>{renderCell(trade,col)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
