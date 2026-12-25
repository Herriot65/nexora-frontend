import { effectiveStatus, tradeAmount } from "./analytics.js";

// One row per journal: results in R compare across journals, while money stays in
// each journal's own currency and is never added up across currencies.
export function journalRows(trades) {
  const rows = new Map();
  for (const trade of trades) {
    const journal = trade.journal ?? {};
    const key = String(journal.id ?? "unknown");
    if (!rows.has(key)) rows.set(key, { id: key, name: journal.name ?? null, currency: journal.currency || "", count: 0, rCount: 0, open: 0, wins: 0, losses: 0, net: 0, money: 0, hasMoney: false });
    const row = rows.get(key), status = effectiveStatus(trade);
    if (status === "OPEN") { row.open += 1; continue; }
    if (status === "UNKNOWN") continue; // Closed without a PnL: no result to count.
    const r = tradeAmount(trade, "R");
    row.count += 1;
    if (status === "WIN") row.wins += 1;
    if (status === "LOSS") row.losses += 1;
    if (Number.isFinite(r)) { row.net += r; row.rCount += 1; }
    if (trade.pnl_amount != null && Number.isFinite(Number(trade.pnl_amount))) { row.money += Number(trade.pnl_amount); row.hasMoney = true; }
  }
  return [...rows.values()].map(row => ({
    ...row,
    winRate: row.wins + row.losses ? (row.wins / (row.wins + row.losses)) * 100 : null,
    // Expectancy in R counts only the trades whose R is known.
    expectancy: row.rCount ? row.net / row.rCount : null,
  }));
}

