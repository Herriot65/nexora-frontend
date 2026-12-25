import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Input } from "@/components/ui/input";

// Risk is kept in the unit it is typed in: % fills risk_percent, money fills risk_amount, and the
// other one is cleared so the server works it out from the journal's starting capital.
export default function TradeRiskInput({percent,amount,onChange,onBlur,capital,unit,currencyLabel="$"}) {
  useLanguage();
  const money = unit === "USD";
  const has = value => value !== "" && value != null;
  const display = money
    ? has(amount) ? Number(amount) : has(percent) && capital > 0 ? Number(percent) * capital / 100 : ""
    : has(percent) ? Number(percent) : has(amount) && capital > 0 ? Number(amount) / capital * 100 : "";
  const hidden = display === "" && (has(percent) || has(amount));
  return <div className="space-y-2">
    <Input id="trade-risk" aria-label={`Risk (${money?currencyLabel:"%"})`} type="number" min="0" step="any" placeholder={hidden ? t("Set starting capital to convert") : "EMPTY"} value={display===""?"":Number(display.toFixed(6))} onBlur={onBlur} onChange={event=>{
      const raw=event.target.value;
      const value=raw===""?null:Number(Number(raw).toFixed(6));
      onChange(money ? {risk_amount:value,risk_percent:null} : {risk_percent:value,risk_amount:null});
    }} className="h-10 border-zinc-800 bg-zinc-900/60 text-sm focus-visible:ring-zinc-400/40"/>
  </div>;
}
