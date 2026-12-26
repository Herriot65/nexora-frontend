import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Input } from "@/components/ui/input";

// PnL is kept in the unit it is typed in: R fills pnl_r, money or % of capital fills pnl_amount, and
// the other one is cleared. The server works out R from the money once the risk is known.
export default function TradePnlInput({r,amount,onChange,onBlur,risk,capital,unit="R",currencyCode="USD"}) {
  useLanguage();
  const has = value => value !== "" && value != null;
  const money = has(amount) ? Number(amount) : has(r) && risk ? Number(r) * risk : null;
  const display = unit === "R"
    ? has(r) ? Number(r) : has(amount) && risk ? Number(amount) / risk : ""
    : money === null ? "" : unit === "PCT" ? (capital > 0 ? money / capital * 100 : "") : money;
  const hidden = display === "" && (has(r) || has(amount));
  function change(raw) {
    const number = raw === "" ? null : Number(raw);
    if (unit === "R") return onChange({pnl_r: number === null ? null : Number(number.toFixed(6)), pnl_amount: null});
    const value = number === null ? null : unit === "PCT" ? number * capital / 100 : number;
    onChange({pnl_amount: value === null ? null : Number(value.toFixed(6)), pnl_r: null});
  }
  return <div className="space-y-2">
    <Input aria-label={`PnL (${unit === "USD" ? currencyCode : unit})`} type="number" step="any" value={display===""?"":Number(Number(display).toFixed(6))} onChange={event=>change(event.target.value)} onBlur={onBlur} placeholder={hidden ? t(unit === "R" ? "Add risk to see R" : "Add risk to convert") : "EMPTY"} className="h-10 border-zinc-800 bg-zinc-900/60"/>
  </div>;
}
