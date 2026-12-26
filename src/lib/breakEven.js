import { translate as t } from "@/i18n/language";

const fmt = value => Number(Number(value).toFixed(2)).toLocaleString(undefined, { maximumFractionDigits: 2 });

// One sentence that says which trades count as break-even with the journal's zone.
export function breakEvenSummary({ method = "ratio", value, currency = "USD", capital = 0, riskCapital = "starting" }) {
  const v = Number(value);
  if (!Number.isFinite(v) || v <= 0) return t("Only a trade at exactly 0 counts as BE.");
  const money = amount => `${currency === "USD" ? "$" : `${currency} `}${fmt(amount)}`;
  if (method === "profit") return t("Trades between −{low} and +{high} count as BE.", { low: money(v), high: money(v) });
  if (method === "percent") {
    const base = riskCapital === "balance" ? t("the balance at each trade's entry") : t("the starting capital");
    const amount = capital > 0 ? capital * v / 100 : null;
    return amount === null
      ? t("Trades within ±{value}% of {base} count as BE.", { value: fmt(v), base })
      : t("Trades within ±{value}% of {base} count as BE: ±{amount} on {capital}.", { value: fmt(v), base, amount: `\u2060${money(amount)}`, capital: money(capital) });
  }
  return t("Trades between −{value}R and +{value}R count as BE.", { value: fmt(v) });
}
