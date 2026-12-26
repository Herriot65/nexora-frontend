import { useEffect, useState } from "react";
import { translate as t } from "@/i18n/language";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Deletes hidden fields for good, with every value saved in them. Built-in fields go through the
// server in one call; the trader's own hidden fields are deleted one by one.
export default function DeleteHiddenFieldsDialog({ open, onOpenChange, builtIns, custom, entryFields, customFields }) {
  const all = [...builtIns, ...custom];
  // Mounted only while open, so every opening starts with all hidden fields picked.
  const [picked, setPicked] = useState(() => all.map(field => field.id));
  const [counts, setCounts] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pickedBuiltIns = builtIns.filter(field => picked.includes(field.id)).map(field => field.id);
  const pickedCustom = custom.filter(field => picked.includes(field.id));
  const builtInKey = pickedBuiltIns.join("|");
  useEffect(() => {
    if (!open || !builtInKey) return undefined;
    let live = true;
    entryFields.deleteFields(builtInKey.split("|"), { dryRun: true })
      .then(result => live && setCounts(previous => ({ ...previous, [builtInKey]: result })))
      .catch(() => live && setCounts(previous => ({ ...previous, [builtInKey]: { unknown: true } })));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recount only when the chosen fields change
  }, [open, builtInKey]);
  const count = builtInKey ? counts[builtInKey] ?? null : { trades: 0, screenshots: 0 };
  const toggle = id => setPicked(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
  const total = pickedBuiltIns.length + pickedCustom.length;
  const summary = count === null ? t("Counting the trades that hold values…")
    : count.unknown ? t("Every value saved in these fields is erased from your trades.")
    : count.trades === 0 && !pickedCustom.length ? t("No trade holds a value in these fields.")
    : [t(count.trades === 1 ? "Values are erased from 1 trade" : "Values are erased from {count} trades", { count: count.trades }),
       count.screenshots ? t(count.screenshots === 1 ? ", with 1 screenshot" : ", with {count} screenshots", { count: count.screenshots }) : "",
       pickedCustom.length ? t(", plus everything saved in your own fields") : "", "."].join("");
  const run = async () => {
    setBusy(true); setError("");
    try {
      if (pickedBuiltIns.length) await entryFields.deleteFields(pickedBuiltIns);
      for (const field of pickedCustom) await customFields.remove(field.definitionId);
      onOpenChange(false);
    } catch {
      setError(t("Could not delete the fields. Nothing was lost; please try again."));
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={value => !busy && onOpenChange(value)}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Delete hidden fields?")}</DialogTitle>
          <DialogDescription>{t("The fields leave this journal and the values saved in them are erased. This can't be undone.")}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-start gap-2.5 py-1">
          {all.map(field => <Checkbox key={field.id} checked={picked.includes(field.id)} onChange={() => toggle(field.id)} label={field.label} />)}
        </div>
        <p role="status" className="text-xs text-zinc-400">{summary}</p>
        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        <DialogFooter>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t("Cancel")}</Button>
          <Button type="button" size="sm" variant="destructive" disabled={busy || !total || count === null} onClick={run}>
            {busy ? t("Deleting…") : t(total === 1 ? "Delete 1 field" : "Delete {count} fields", { count: total })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
