import { getLanguage, translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, ChevronRight, Plus, Trash2, Layers3, FlaskConical, Sparkles, ArrowUpRight } from "lucide-react";
import DepthScene from "@/components/motion/DepthScene";
import { useDesign } from "@/lib/design";

import { useAuth } from "@/auth/useAuth";
import { useJournal } from "@/journals/useJournal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import JournalSettingsDialog from "@/components/journal/JournalSettingsDialog";
import { scopeHref } from "@/journals/journalScope";
import JournalFormDialog from "@/components/dashboard/JournalFormDialog";
import AppShell from "@/components/layout/AppShell";

const JOURNAL_TYPE_LABEL = {
  trading: "Trading Journal",
  backtest: "Backtest Journal",
};

function JournalCard({ journal, onDelete, onOpen, onRename, onSettings, onArchive, busy }) {
  useLanguage();
  const [design] = useDesign();
  const typeLabel = JOURNAL_TYPE_LABEL[journal.journalType] ?? "Journal";
  return (
    <article className="nx-surface nx-account-card group relative overflow-hidden p-5 transition-colors hover:border-primary/25">
      <div className="mb-6 flex items-center justify-between">
        <span className="nx-account-icon flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-primary/[0.07] text-primary">
          <BookOpen className="size-[18px]" />
        </span>
        <button
          type="button"
          onClick={() => onDelete(journal)}
          className="rounded-md p-2 text-zinc-500 transition-colors hover:bg-destructive/10 hover:text-destructive"
          aria-label={t("Delete journal {name}", {name: journal.name})}
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
      <p className="nx-eyebrow !text-muted-foreground">{t(typeLabel)}{journal.is_archived ? ` · ${t("Archived")}` : ""}</p>
      <button
        type="button"
        onClick={onOpen}
        className="mt-2 flex w-full items-center justify-between gap-3 rounded-sm text-left"
      >
        <span className="truncate text-[20px] font-medium tracking-[-0.035em]">{journal.name}</span>
        <ChevronRight className="size-4 text-zinc-600 transition-transform group-hover:translate-x-1 group-hover:text-primary" />
      </button>
      <dl className="mt-6 flex items-end justify-between border-t border-border/60 pt-4">
        <div>
          <dt className="text-[10px] text-muted-foreground">{t("Starting capital")}</dt>
          <dd className="mt-1 text-[15px] font-medium tabular-nums">
            {journal.startingCapital != null
              ? Number(journal.startingCapital).toLocaleString(getLanguage(), {
                  maximumFractionDigits: 2,
                })
              : "—"}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-[10px] text-muted-foreground">{t("Currency")}</dt>
          <dd className="mt-1 text-[12px] text-zinc-300">{journal.currency || "—"}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onRename}>{t("Rename")}</Button>
        <Button size="sm" variant="outline" onClick={onSettings}>{t("Journal settings")}</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={onArchive}>{t(journal.is_archived ? "Restore" : "Archive")}</Button>
      </div>
      {design !== "classic" && <button type="button" onClick={onOpen} className="nx-open-account"><span>{t("Open journal")}</span><ArrowUpRight className="size-4" /></button>}
    </article>
  );
}

function OnboardingHero({ userName, onCreateClick }) {
  useLanguage();
  const [design] = useDesign();
  return (
    <div className="nx-onboarding flex flex-col items-center justify-center py-20 text-center">
      {design !== "classic" && <div className="nx-onboarding-depth"><DepthScene /></div>}
      {/* Icon */}
      <div className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
        <BookOpen className="size-7 text-emerald-400" />
      </div>

      {/* Heading */}
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-100">
        {userName ? t("Welcome, {name}!", { name: userName }) : t("Welcome to Nexora!")}
      </h2>
      <p className="mt-2 max-w-sm text-sm text-zinc-400">{t("A journal is your personal trading environment — it holds your trades, analytics, and settings all in one place.")}</p>

      {/* Steps */}
      <div className="mt-8 grid w-full max-w-lg gap-3 text-left sm:grid-cols-3">
        {[
          {
            step: "1",
            title: "Create a journal",
            desc: "Set your starting capital, currency, and break-even method.",
          },
          {
            step: "2",
            title: "Log your trades",
            desc: "Record entries, exits, emotions, and setups as you trade.",
          },
          {
            step: "3",
            title: "Track your edge",
            desc: "See your equity curve, win rate, and performance heatmap.",
          },
        ].map(({ step, title, desc }) => (
          <div key={step} className="rounded-lg border border-zinc-800/60 bg-zinc-900/40 p-4">
            <div className="mb-2 flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-bold text-emerald-400 ring-1 ring-emerald-500/20">
              {step}
            </div>
            <p className="text-xs font-semibold text-zinc-200">{t(title)}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">{t(desc)}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <Button className="mt-8" onClick={onCreateClick}>
        <Plus className="size-4" />{t("Create your first journal")}</Button>
    </div>
  );
}

export default function Journals() {
  useLanguage();
  const [design] = useDesign();
  const immersive = design !== "classic";
  const navigate = useNavigate();
  const { user } = useAuth();
  const { journals, activeJournals, loading, error, createJournal, deleteJournal, updateJournal } = useJournal();
  const [status, setStatus] = useState("active");
  const [editing, setEditing] = useState(null);
  const [archiving, setArchiving] = useState(null);
  const [archiveError, setArchiveError] = useState(null);
  const visibleJournals = journals.filter(journal => status === "archived" ? journal.is_archived : !journal.is_archived);
  async function archive(journal) {
    setArchiving(journal.id); setArchiveError(null);
    try { await updateJournal(journal.id, {isArchived: !journal.is_archived}); }
    catch (err) { setArchiveError(err?.response?.data?.detail ?? err.message); }
    finally { setArchiving(null); }
  }
  const [createOpen, setCreateOpen] = useState(false);
  const [journalToDelete, setJournalToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const handleCreate = async (payload) => {
    const created = await createJournal(payload);
    navigate(scopeHref("/trades", String(created.id)));
  };

  const handleDeleteConfirm = async () => {
    if (!journalToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteJournal(journalToDelete.id);
      setJournalToDelete(null);
    } catch (err) {
      setDeleteError(err?.response?.data?.detail ?? err.message ?? "Failed to delete journal");
    } finally {
      setDeleting(false);
    }
  };

  const hasJournals = !loading && journals.length > 0;

  return (
    <AppShell>
      {(error || archiveError) && <p role="alert" className="mb-4 text-sm text-destructive">{error || archiveError}</p>}
      <div className="space-y-8">
        {/* Page header — only shown when journals exist */}
        {(loading || hasJournals) && (
          <div className={`nx-page-header${immersive ? " nx-accounts-hero" : ""}`}>
            <div>
              <p className={immersive ? "nx-hero-tag" : "nx-eyebrow mb-3"}>{immersive && <span />}{t("Your trading journals")}</p>
              {immersive && <p className="nx-welcome">{user?.first_name ? t("Welcome back, {name}.", { name: user.first_name }) : t("Welcome back.")}</p>}
              <h1 className="nx-page-title">
                {t("Manage journals")}
              </h1>
              <p className="nx-subtitle">{t("Create, configure and organize your journals.")}</p>
              {immersive && <div className="nx-hero-actions">
                <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{t("New Journal")}</Button>
                <Button variant="ghost" onClick={() => navigate("/coach")}><Sparkles className="size-4" />{t("AI Coach")}<ArrowUpRight className="size-3.5" /></Button>
              </div>}
            </div>
            {immersive ? <DepthScene /> : <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />{t("New Journal")}</Button>}
          </div>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-[88px] rounded-xl" />
            ))}
          </div>
        )}

        {/* Onboarding — shown only on first visit with no journals */}
        {!loading && journals.length === 0 && (
          <OnboardingHero userName={user?.first_name} onCreateClick={() => setCreateOpen(true)} />
        )}

        {/* Journal grid — shown only when journals exist */}
        {hasJournals && (
          <div>
            {immersive && <div className="nx-workspace-stats">
              {[[Layers3, "Active journals", activeJournals.length], [BookOpen, "Trading journals", activeJournals.filter(j => j.journalType === "trading").length], [FlaskConical, "Backtesting journals", activeJournals.filter(j => j.journalType === "backtest").length]].map(([Icon, label, value]) => <div key={label}><span className="nx-stat-icon"><Icon className="size-4" /></span><div><p>{t(label)}</p><strong>{value}</strong></div></div>)}
            </div>}
            <nav className="nx-tabs mb-4" aria-label={t("Journal status")}>
              <button type="button" className="nx-tab" aria-current={status === "active" ? "page" : undefined} onClick={() => setStatus("active")}>{t("Active journals")}</button>
              <button type="button" className="nx-tab" aria-current={status === "archived" ? "page" : undefined} onClick={() => setStatus("archived")}>{t("Archived journals")}</button>
            </nav>
            {!visibleJournals.length && <p className="mb-4 text-sm text-muted-foreground">{t(status === "archived" ? "No archived journals" : "No active journals")}</p>}
            <h2 className="nx-eyebrow mb-4 !text-muted-foreground">{t("Your Journals")}</h2>
            <div className="nx-account-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleJournals.map((j) => (
                <div key={j.id}>
                  <JournalCard
                    journal={j}
                    onDelete={setJournalToDelete}
                    onOpen={() => navigate(scopeHref("/dashboard", String(j.id)))}
                    onRename={() => setEditing(j.id)}
                    onSettings={() => navigate(scopeHref(`/journals/${j.id}/settings`, String(j.id)))}
                    onArchive={() => archive(j)}
                    busy={archiving === j.id}
                  />
                </div>
              ))}
              {immersive && <button type="button" className="nx-new-account" onClick={() => setCreateOpen(true)}><span><Plus className="size-5" /></span><strong>{t("New Journal")}</strong><p>{t("Set your starting capital, currency, and break-even method.")}</p></button>}
            </div>
          </div>
        )}
      </div>

      <JournalSettingsDialog open={editing != null} journal={journals.find(journal => journal.id === editing)} onClose={() => setEditing(null)} />
      <JournalFormDialog open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} />

      <Dialog
        open={!!journalToDelete}
        onOpenChange={(v) => {
          if (!v) {
            setJournalToDelete(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("Delete “")}{journalToDelete?.name}&rdquo;?</DialogTitle>
            <DialogDescription>{t("All trades, analytics, and catalog data in this journal will be permanently deleted. This action cannot be undone.")}</DialogDescription>
          </DialogHeader>
          {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setJournalToDelete(null);
                setDeleteError(null);
              }}
              disabled={deleting}
            >{t("Cancel")}</Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={deleting}>
              {deleting ? t("Deleting…") : t("Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
