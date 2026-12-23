import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Plus } from "lucide-react";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useAuth } from "@/auth/useAuth";
import { useJournal } from "@/journals/useJournal";
import { scopeHref } from "@/journals/journalScope";
import { useDesign } from "@/lib/design";
import DepthScene from "@/components/motion/DepthScene";
import { Button } from "@/components/ui/button";
import JournalFormDialog from "./JournalFormDialog";

// The first screen of an account without journals: what a journal is, and a button to create one.
export default function JournalWelcome() {
  useLanguage();
  const [design] = useDesign();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createJournal } = useJournal();
  const [createOpen, setCreateOpen] = useState(false);
  const userName = user?.first_name;
  async function handleCreate(payload) {
    const created = await createJournal(payload);
    navigate(scopeHref("/trades", String(created.id)));
  }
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
      <Button className="mt-8" onClick={() => setCreateOpen(true)}>
        <Plus className="size-4" />{t("Create your first journal")}</Button>
      <JournalFormDialog open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} />
    </div>
  );
}
