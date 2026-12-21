import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/i18n/useLanguage";
import { useJournal } from "@/journals/useJournal";
import AppShell from "@/components/layout/AppShell";
import AnalyticsTab from "@/components/analytics/AnalyticsTab";
import { SegmentedControl } from "@/components/analytics/AnalyticsCard";

const TYPES = [{ value: "trading", label: "Trading" }, { value: "backtest", label: "Backtesting" }];

// All-journal Analytics: the same board as a single journal, fed with every closed
// trade from the user's active journals of one type. Results are combined in R.
export default function CombinedAnalytics() {
  const { t } = useLanguage();
  const [, setUrl] = useSearchParams();
  const { journalTypeFilter } = useJournal();
  const type = journalTypeFilter === "backtest" ? "backtest" : "trading";
  const journal = { id: `all:${type}`, name: t("All journals"), combined: true, startingCapital: 0 };
  function changeType(value) {
    setUrl(current => { const next = new URLSearchParams(current); next.set("journal_type", value); return next; });
  }
  return <AppShell>
    <div className="nx-page-header">
      <div>
        <h1 className="nx-page-title">{t("Analytics")}</h1>
        <p className="nx-subtitle">{t("All active journals")}</p>
      </div>
      <SegmentedControl label={t("Journal type")} options={TYPES} value={type} onChange={changeType} />
    </div>
    <AnalyticsTab key={journal.id} embedded journal={journal} syntheticEnabled={false} onToggleSynthetic={() => {}} />
  </AppShell>;
}
