import { lazy, Suspense, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { useJournal } from "@/journals/useJournal";
import { scopeHref } from "@/journals/journalScope";
// Each section loads on its own, so signing in to the dashboard doesn't fetch the trade form and its editor.
const OverviewTab = lazy(() => import("@/components/journal/OverviewTab"));
const TradesTab = lazy(() => import("@/components/journal/TradesTab"));
const BreakdownTab = lazy(() => import("@/components/journal/BreakdownTab"));
const CustomFieldsTab = lazy(() => import("@/components/journal/CustomFieldsTab"));
const JournalAnalyticsTab = lazy(() => import("@/components/analytics/AnalyticsTab"));
const GlobalJournalView = lazy(() => import("@/components/global/GlobalJournalView"));
const CombinedAnalytics = lazy(() => import("@/components/global/CombinedAnalytics"));
const CombinedDashboard = lazy(() => import("@/components/global/CombinedDashboard"));
import AppShell from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import JournalWelcome from "@/components/dashboard/JournalWelcome";
import JournalSettingsDialog from "@/components/journal/JournalSettingsDialog";
import { MT5ImportDialog } from "@/components/journal/MT5ImportDialog";

export default function Journal({ section = "trades" }) {
  const { journalScope, journals, loading, error } = useJournal();
  // A new account starts with the welcome screen; archived journals still count as journals.
  if (section !== "settings" && !loading && !error && !journals.length) return <AppShell><JournalWelcome /></AppShell>;
  if (journalScope === "all" && section === "overview") return <Suspense fallback={<p role="status">Loading…</p>}><CombinedDashboard /></Suspense>;
  if (journalScope === "all" && section === "analytics") return <Suspense fallback={<p role="status">Loading…</p>}><CombinedAnalytics /></Suspense>;
  if (journalScope === "all" && section !== "settings") return <Suspense fallback={<p role="status">Loading…</p>}><GlobalJournalView /></Suspense>;
  return <JournalPage key={`${section}:${journalScope}`} section={section} />;
}
function JournalPage({ section }) {
  const { t } = useLanguage();
  const { activeJournal: journal, journalScope, loading, error, setSyntheticData, updateJournal, refreshAnalytics } = useJournal();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const view = params.get("view");
  const title = { overview: "Dashboard", trades: "Trades", analytics: "Analytics", settings: "Journal settings" }[section];
  const available = !!journal;
  const href = path => scopeHref(path, journalScope);
  async function toggleSynthetic(enabled) {
    setBusy(true); setActionError(null);
    try { await setSyntheticData(journal.id, enabled); setRefreshKey(value => value + 1); }
    catch (err) { setActionError(err?.response?.data?.detail ?? err.message); }
    finally { setBusy(false); }
  }
  async function archive() {
    setBusy(true); setActionError(null);
    try { await updateJournal(journal.id, {isArchived: !journal.is_archived}); }
    catch (err) { setActionError(err?.response?.data?.detail ?? err.message); }
    finally { setBusy(false); }
  }
  function navigateTab(tab) {
    const path = {overview:"/dashboard",trades:"/trades",analytics:"/analytics",settings:`/journals/${journal.id}/settings`}[tab] ?? "/analytics";
    navigate(scopeHref(path, journalScope));
  }
  function changeView(next) {
    setParams(current => {const updated = new URLSearchParams(current); updated.set("view", next); return updated;});
  }
  return <AppShell>
    <div className="nx-page-header">
      <div><h1 className="nx-page-title">{t(title)}</h1>{section === "settings" && <p className="nx-subtitle">{journal?.name ?? t("All journals")}</p>}</div>
      {available && section !== "settings" && <Button asChild variant="outline"><Link to={href(`/journals/${journal.id}/settings`)} aria-label={t("Journal settings")}><Settings2 className="size-4" /><span className="hidden sm:inline">{t("Journal settings")}</span></Link></Button>}
    </div>
    {loading ? <p role="status">{t("Loading…")}</p> : error ? <p role="alert">{t(error)}</p> : !available ? <section className="nx-surface space-y-4 p-6">
      <h2 className="text-lg font-medium">{t(journalScope === "all" ? "Select a journal to continue" : "Journal unavailable")}</h2>
      <p className="text-sm text-muted-foreground">{t(journalScope === "all" ? "Combined journal data is not available yet. Select an individual journal to view performance, trades or analytics." : "This journal is unavailable or you do not have access to it.")}</p>
      <Button asChild variant="outline"><Link to={href("/journals")}>{t("Manage journals")}</Link></Button>
    </section> : <Suspense fallback={<p role="status">{t("Loading…")}</p>}>
      {journal.is_archived && <p role="status" className="nx-surface mb-4 p-4 text-sm">{t("This journal is archived. Its history and configuration are preserved and excluded from active-journal scope.")}</p>}
      {actionError && <p role="alert" className="mb-4 text-sm text-destructive">{actionError}</p>}
      {section === "overview" && <OverviewTab journal={journal} jLoading={loading} onNavigate={navigateTab} syntheticEnabled={!!journal.synthetic_data_enabled} />}
      {section === "trades" && <TradesTab key={`${journal.id}:${refreshKey}`} journalId={journal.id} breakEvenMethod={journal.breakEvenMethod ?? "ratio"} refreshKey={refreshKey} />}
      {section === "analytics" && <>
        <nav className="nx-tabs mb-6" aria-label={t("Analytics sections")}>
          <button className="nx-tab" aria-current={view !== "breakdown" ? "page" : undefined} onClick={() => changeView("performance")}>{t("Performance")}</button>
          <button className="nx-tab" aria-current={view === "breakdown" ? "page" : undefined} onClick={() => changeView("breakdown")}>{t("Breakdown")}</button>
        </nav>
        <div hidden={view === "breakdown"}><JournalAnalyticsTab embedded journal={journal} jLoading={loading} syntheticEnabled={!!journal.synthetic_data_enabled} syntheticBusy={busy} syntheticError={actionError} onToggleSynthetic={toggleSynthetic} /></div>
        <div hidden={view !== "breakdown"}><BreakdownTab journal={journal} active={view === "breakdown"} syntheticEnabled={!!journal.synthetic_data_enabled} /></div>
      </>}
      {section === "settings" && <>
        <nav className="nx-tabs mb-6" aria-label={t("Settings sections")}>
          <button className="nx-tab" aria-current={view !== "custom-fields" ? "page" : undefined} onClick={() => changeView("general")}>{t("General and financial")}</button>
          <button className="nx-tab" aria-current={view === "custom-fields" ? "page" : undefined} onClick={() => changeView("custom-fields")}>{t("Journal fields")}</button>
        </nav>
        {view === "custom-fields" ? <CustomFieldsTab journalId={journal.id} active /> : <div className="grid gap-5 lg:grid-cols-2">
          <section className="nx-surface p-6"><h2 className="text-lg font-medium">{t("General and financial")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Configure the name, type, currency, starting capital and break-even rules for this journal.")}</p><Button className="mt-5" variant="outline" onClick={() => setSettingsOpen(true)}>{t("Edit journal settings")}</Button></section>
          <section className="nx-surface p-6"><h2 className="text-lg font-medium">{t("Data import")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Import an existing MetaTrader 5 report into this journal.")}</p><Button className="mt-5" variant="outline" onClick={() => setImportOpen(true)}>{t("Import MT5 Report")}</Button></section>
          <section className="nx-surface p-6"><h2 className="text-lg font-medium">{t("Journal management")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Archiving preserves all trades and settings. Deletion requires confirmation in Manage journals.")}</p><div className="mt-5 flex flex-wrap gap-2"><Button disabled={busy} variant="outline" onClick={archive}>{t(journal.is_archived ? "Restore journal" : "Archive journal")}</Button><Button asChild variant="outline"><Link to={href("/journals")}>{t("Manage journals")}</Link></Button></div></section>
        </div>}
      </>}
      <JournalSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} journal={journal} />
      <MT5ImportDialog open={importOpen} onClose={() => setImportOpen(false)} journal={journal} onSuccess={() => {setRefreshKey(value => value + 1); refreshAnalytics();}} />
    </Suspense>}
  </AppShell>;
}
