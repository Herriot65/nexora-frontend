import { createRoot } from "react-dom/client";
import AnalyticsTab from "../src/components/analytics/AnalyticsTab";
import OverviewTab from "../src/components/journal/OverviewTab";
import BreakdownTab from "../src/components/journal/BreakdownTab";
import { JournalContext } from "../src/journals/JournalContext";
import api from "../src/api/axios";
import "../src/index.css";
const values = [2, -1, 0, 3, -2, -1, 0, 4];
let rows = values.map((r, i) => ({
  id: i + 1,
  pnl_r: r,
  entry_datetime: `2025-01-${String(i + 1).padStart(2, "0")}T10:00:00`,
  asset: i === 0 ? "GBPJPY" : i % 2 ? "EURUSD" : "USDJPY",
  side: i % 2 ? "BUY" : "SELL",
  risk_percent: 2,
}));
rows.push({
  id: 9,
  pnl_r: 7,
  entry_datetime: "2026-09-04T12:00:00",
  asset: "EURUSD",
  side: "BUY",
  risk_percent: 2,
});
// A larger deterministic dataset for design screenshots; unrelated to the saved sample journal.
if (new URLSearchParams(location.search).has("dense")) {
  let seed = 17;
  rows = Array.from({ length: 126 }, (_, i) => {
    seed = (seed * 16807) % 2147483647;
    const random = seed / 2147483647;
    const date = new Date(
      Date.UTC(2025, 0, 2 + i * 2, [2, 8, 9, 10, 13, 14, 15, 16][i % 8], i % 60),
    );
    const result =
      random < 0.08
        ? 0
        : random < 0.48
          ? -Math.round((0.4 + random * 2) * 100) / 100
          : Math.round((0.3 + (random - 0.48) * 7) * 100) / 100;
    return {
      id: i + 1,
      pnl_r: result,
      entry_datetime: date.toISOString(),
      asset: ["EURUSD", "GBPUSD", "USDJPY", "XAUUSD", "NAS100"][i % 5],
      side: i % 3 ? "BUY" : "SELL",
      risk_percent: 1,
    };
  });
}
// Synthetic calendar cases for responsive values, counts, and genuine zero results.
if (new URLSearchParams(location.search).has("calendar")) {
  rows = [[15,-1],[17,1.25],[17,1.75],[20,0],[21,-0.95]].map(([day,r],i)=>({
    id:i+1,pnl_r:r,risk_percent:1,asset:i===4?"GBPUSD":"EURUSD",side:"BUY",
    entry_datetime:`2026-12-${day}T10:00:00Z`,exit_datetime:`2026-12-${day}T11:00:00Z`,
  }));
}
// Win-rate denominator and zero-data cases for the BE toggle.
const outcomeMode=new URLSearchParams(location.search).get('outcomes');
if(outcomeMode) rows=({mixed:[2,-1,0],be:[0,0],nobe:[2,-1],open:[3]}[outcomeMode]??[]).map((r,i)=>({id:i+1,pnl_r:outcomeMode==='open'?null:r,risk_percent:1,asset:'EURUSD',entry_datetime:`2026-01-0${i+1}T10:00:00Z`,exit_datetime:outcomeMode==='open'?null:`2026-01-0${i+1}T11:00:00Z`}));
api.defaults.adapter = async (config) => {
  const detailId = config.url.match(/\/trades\/(\d+)\/$/)?.[1];
  return {
    data: detailId
      ? { ...rows.find(row => String(row.id) === detailId) }
      : { results: rows.map(row => ({...row, analytics_only: true})), count: rows.length },
    status: 200, statusText: "OK", headers: { "content-type": "application/json" }, config,
  };
};
const journal = {
  id: 1,
  name: "Test journal",
  startingCapital: Number(new URLSearchParams(location.search).get("capital")) || 50,
  currency: "USD",
  breakEvenMethod: "ratio",
  breakEvenValue: 0,
};
createRoot(document.getElementById("root")).render(
  <JournalContext.Provider value={{ activeWorkspace: journal, analyticsVersion: 0 }}>
    <main style={{ maxWidth: 1280, margin: "0 auto", padding: 16 }}>
      {new URLSearchParams(location.search).has("breakdown")
        ? <BreakdownTab journal={journal} active syntheticEnabled={false} />
        : new URLSearchParams(location.search).has("overview")
        ? <OverviewTab journal={journal} onNavigate={() => {}} />
        : <AnalyticsTab journal={journal} syntheticEnabled={true} onToggleSynthetic={() => {}} />}
    </main>
  </JournalContext.Provider>,
);
