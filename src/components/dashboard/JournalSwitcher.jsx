import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Check, ChevronDown, Plus, Settings2 } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useJournal } from "@/journals/useJournal";
import { scopeHref } from "@/journals/journalScope";
import JournalFormDialog from "./JournalFormDialog";

export default function JournalSwitcher({ compact = false }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { activeJournals, activeJournal, journalScope, selectJournal, createJournal } = useJournal();
  const [createOpen, setCreateOpen] = useState(false);
  // Archived journals are selectable only through an explicit management action.
  const choices = activeJournal?.is_archived ? [...activeJournals, activeJournal] : activeJournals;
  return <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className={cn("min-w-0 w-full justify-between gap-2", compact && "px-0 justify-center")} aria-label={t("Switch journal")}>
        <BookOpen className="size-3.5 shrink-0 text-muted-foreground" />
        <span className={cn("truncate", compact && "hidden")}>{journalScope === "all" ? t("All journals") : activeJournal?.name ?? t("Journal unavailable")}</span>
        <ChevronDown className="size-3.5 shrink-0" />
      </Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuItem onClick={() => selectJournal(null)}><Check className={cn("size-3.5", journalScope !== "all" && "opacity-0")} />{t("All journals")}</DropdownMenuItem>
        {choices.map(journal => <DropdownMenuItem key={journal.id} onClick={() => selectJournal(journal)}>
          <Check className={cn("size-3.5 shrink-0", String(journal.id) !== journalScope && "opacity-0")} /><span className="truncate">{journal.name}{journal.is_archived ? ` · ${t("Archived")}` : ""}</span>
        </DropdownMenuItem>)}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setCreateOpen(true)}><Plus className="size-3.5" />{t("New journal")}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate(scopeHref("/journals", journalScope))}><Settings2 className="size-3.5" />{t("Manage journals")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <JournalFormDialog open={createOpen} onOpenChange={setCreateOpen} onSubmit={async payload => {
      const journal = await createJournal(payload);
      navigate(scopeHref("/trades", String(journal.id)));
    }} />
  </>;
}
