import { useNavigate, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/i18n/useLanguage";
import { useJournal } from "@/journals/useJournal";
import { scopeHref } from "@/journals/journalScope";
import AppShell from "@/components/layout/AppShell";
import OverviewTab from "@/components/journal/OverviewTab";
import { SegmentedControl } from "@/components/analytics/AnalyticsCard";

const TYPES = [{ value: "trading", label: "Trading" }, { value: "backtest", label: "Backtesting" }];

// All-journal Dashboard: the same overview as one journal, fed with every trade from the
// user's active journals of one type, plus how each journal contributes. Results are in R.
export default function CombinedDashboard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [, setUrl] = useSearchParams();
  const { journalTypeFilter, loading } = useJournal();
  const type = journalTypeFilter === "backtest" ? "backtest" : "trading";
  const journal = { id: `all:${type}`, name: t("All journals"), combined: true, startingCapital: 0 };
  function changeType(value) {
    setUrl(current => { const next = new URLSearchParams(current); next.set("journal_type", value); return next; });
  }
  function onNavigate(tab) {
    const path = { analytics: "/analytics", trades: "/trades" }[tab] ?? "/dashboard";
    navigate(scopeHref(path, "all", `journal_type=${type}`));
  }
  return <AppShell>
    <div className="nx-page-header">
      <div>
        <h1 className="nx-page-title">{t("Dashboard")}</h1>
        <p className="nx-subtitle">{t("All active journals")}</p>
      </div>
      <SegmentedControl label={t("Journal type")} options={TYPES} value={type} onChange={changeType} />
    </div>
    <OverviewTab key={journal.id} journal={journal} jLoading={loading} onNavigate={onNavigate} syntheticEnabled={false} />
  </AppShell>;
}
