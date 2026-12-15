import { useState } from "react";
import { useJournal } from "@/journals/useJournal";
import { useLanguage } from "@/i18n/useLanguage";
import { Button } from "@/components/ui/button";

export default function JournalMetadataReview() {
  const { journals, resolveMetadata } = useJournal();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const journal = journals.find(item => item.metadataConflicts?.length);
  if (!journal) return null;
  const labels = { journalType: "Journal Type", currency: "Currency", startingCapital: "Starting Capital", breakEvenMethod: "Break-Even Method", breakEvenValue: "BE Threshold", displayUnit: "Display unit", name: "Name" };
  async function resolve(useLocal) {
    setBusy(true); setError(null);
    try { await resolveMetadata(journal.id, useLocal); }
    catch (err) { setError(err?.response?.data?.detail ?? err.message); }
    finally { setBusy(false); }
  }
  return <details className="nx-surface mb-4 p-4">
    <summary className="cursor-pointer text-sm">{t("Review saved journal configuration")}: {journal.name}</summary>
    <p className="my-3 text-sm text-muted-foreground">{t("This browser has different journal settings. Saved server settings are in use. Review before applying browser values.")}</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-xs">
      <thead><tr><th>{t("Field")}</th><th>{t("Server")}</th><th>{t("This browser")}</th></tr></thead>
      <tbody>{journal.metadataConflicts.map(item => <tr key={item.field}><td className="py-2">{t(labels[item.field] ?? item.field)}</td><td>{String(item.server ?? "—")}</td><td>{String(item.local)}</td></tr>)}</tbody>
    </table></div>
    {error && <p role="alert">{error}</p>}
    <div className="mt-3 flex flex-wrap gap-2"><Button disabled={busy} onClick={() => resolve(false)}>{t("Keep server settings")}</Button><Button variant="outline" disabled={busy} onClick={() => resolve(true)}>{t("Apply browser settings")}</Button></div>
  </details>;
}
