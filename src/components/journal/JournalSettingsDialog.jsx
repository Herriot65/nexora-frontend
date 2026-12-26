import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/useLanguage";
import { translate as t } from "@/i18n/language";
import { useJournal } from "@/journals/useJournal";
import { breakEvenSummary } from "@/lib/breakEven";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export default function JournalSettingsDialog({ open, onClose, journal }) {
  useLanguage();
  const { updateJournal } = useJournal();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Local form state — reinitialised each time the dialog opens
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("");
  const [startingCapital, setStartingCapital] = useState("");
  const [journalType, setJournalType] = useState("trading");
  const [breakEvenMethod, setBreakEvenMethod] = useState("ratio");
  const [breakEvenValue, setBreakEvenValue] = useState("");
  const [riskCapital, setRiskCapital] = useState("starting");
  const [entryRiskUnit, setEntryRiskUnit] = useState("PCT");
  const [entryPnlUnit, setEntryPnlUnit] = useState("R");
  const [ratingStyle, setRatingStyle] = useState("score");
  // Entry defaults appear only once the backend stores them, so nothing is offered that would not save.
  const hasEntryDefaults = journal?.entry_risk_unit !== undefined;
  const hasCapital = Number(startingCapital) > 0;

  // Reset form fields from journal prop whenever dialog opens
  useEffect(() => {
    if (!open || !journal) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset the editable settings draft from the selected journal on opening.
    setName(journal.name ?? "");
    setCurrency(journal.currency ?? "");
    setStartingCapital(journal.startingCapital != null ? String(journal.startingCapital) : "");
    setJournalType(journal.journalType ?? "trading");
    setBreakEvenMethod(journal.breakEvenMethod ?? "ratio");
    setBreakEvenValue(journal.breakEvenValue != null ? String(journal.breakEvenValue) : "");
    setRiskCapital(journal.riskCapital ?? journal.risk_capital ?? "starting");
    setEntryRiskUnit(journal.entry_risk_unit ?? "PCT");
    setEntryPnlUnit(journal.entry_pnl_unit ?? "R");
    setRatingStyle(journal.rating_style ?? "score");
    setSaveError(null);
  }, [open, journal]);

  const handleSave = async () => {
    if (!journal) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateJournal(journal.id, {
        name: name.trim() || journal.name,
        currency: currency.trim() || undefined,
        startingCapital: startingCapital !== "" ? Number(startingCapital) : undefined,
        journalType: journalType || undefined,
        // A threshold in % and risk measured against the balance need a capital; without one they fall back.
        breakEvenMethod: breakEvenMethod === "percent" && !hasCapital ? "ratio" : breakEvenMethod || undefined,
        breakEvenValue: breakEvenValue !== "" ? Number(breakEvenValue) : undefined,
        ...(journal.risk_capital !== undefined ? { riskCapital: hasCapital ? riskCapital : "starting" } : {}),
        ...(hasEntryDefaults ? {
          // Results in % need a starting capital, so they fall back to R without one. Money needs none.
          entryRiskUnit,
          entryPnlUnit: hasCapital || entryPnlUnit !== "PCT" ? entryPnlUnit : "R",
          ratingStyle,
        } : {}),
      });
      onClose();
    } catch (err) {
      setSaveError(err?.response?.data?.detail ?? err.message ?? "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const fieldClass =
    "w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-400/40";
  const selectClass = fieldClass;
  const labelClass = "text-xs font-medium text-zinc-500";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Journal Settings")}</DialogTitle>
          <DialogDescription className="sr-only">{t("Edit journal configuration.")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Name */}
          <div className="space-y-1.5">
            <label htmlFor="journal-settings-name" className={labelClass}>{t("Name")}</label>
            <input
              className={fieldClass}
              id="journal-settings-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("Journal name")}
            />
          </div>

          {/* Type */}
          <div className="space-y-1.5">
            <label htmlFor="journal-settings-type" className={labelClass}>{t("Type")}</label>
            <select
              className={selectClass}
              id="journal-settings-type"
              value={journalType}
              onChange={(e) => setJournalType(e.target.value)}
            >
              <option value="trading">{t("Trading Journal")}</option>
              <option value="backtest">{t("Backtest Journal")}</option>
            </select>
          </div>

          {/* Currency + Starting Capital side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="journal-settings-currency" className={labelClass}>{t("Currency")}</label>
              <input
                className={fieldClass}
                id="journal-settings-currency"
              value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="USD"
                maxLength={6}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="journal-settings-capital" className={labelClass}>{t("Starting Capital")}</label>
              <input
                className={fieldClass}
                type="number"
                min="0"
                id="journal-settings-capital"
              value={startingCapital}
                onChange={(e) => setStartingCapital(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          {/* Break-even zone: one value and its unit. */}
          <div className="space-y-1.5">
            <label htmlFor="journal-settings-be-value" className={labelClass}>{t("Break-even zone")}</label>
            <div className="flex gap-2">
              <input
                className={`${fieldClass} min-w-0 flex-1`}
                type="number"
                min="0"
                step="any"
                id="journal-settings-be-value"
                value={breakEvenValue}
                onChange={(e) => setBreakEvenValue(e.target.value)}
                placeholder="0"
              />
              <select
                className={`${selectClass.replace("w-full", "")} w-24 shrink-0`}
                id="journal-settings-be-method"
                aria-label={t("Break-even unit")}
                value={breakEvenMethod === "percent" && !hasCapital ? "ratio" : breakEvenMethod}
                onChange={(e) => setBreakEvenMethod(e.target.value)}
              >
                <option value="ratio">R</option>
                <option value="profit">{currency || "USD"}</option>
                <option value="percent" disabled={!hasCapital}>%</option>
              </select>
            </div>
            <p className="text-[11px] leading-4 text-zinc-500">{breakEvenSummary({ method: breakEvenMethod === "percent" && !hasCapital ? "ratio" : breakEvenMethod, value: breakEvenValue, currency: currency || "USD", capital: Number(startingCapital), riskCapital })}</p>
          </div>
          {/* The capital that risk % and % results are measured against. */}
          {journal?.risk_capital !== undefined && (
            <div className="space-y-1.5">
              <label htmlFor="journal-settings-risk-capital" className={labelClass}>{t("Risk % measured against")}</label>
              <select className={selectClass} id="journal-settings-risk-capital" value={hasCapital ? riskCapital : "starting"} onChange={(e) => setRiskCapital(e.target.value)}>
                <option value="starting">{t("Starting capital")}</option>
                <option value="balance" disabled={!hasCapital}>{t("Current balance")}</option>
              </select>
              <p className="text-[11px] leading-4 text-zinc-500">{riskCapital === "balance" && hasCapital
                ? t("Each trade uses the starting capital plus the results of the trades closed before it. Changing an earlier trade updates the ones after it.")
                : t("Every trade uses the starting capital.")}</p>
            </div>
          )}
          {hasEntryDefaults && (
            <fieldset className="space-y-3 border-t border-zinc-800 pt-4">
              <legend className="pb-1 text-xs font-medium text-zinc-300">{t("Entry defaults")}</legend>
              <p className="text-[11px] leading-4 text-zinc-500">{t("How new trades start in this journal. You can still switch any field while entering a trade.")}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="journal-settings-risk-unit" className={labelClass}>{t("Risk entered in")}</label>
                  <select className={selectClass} id="journal-settings-risk-unit" value={entryRiskUnit} onChange={(e) => setEntryRiskUnit(e.target.value)}>
                    <option value="PCT">%</option>
                    <option value="USD">{currency || "USD"}</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="journal-settings-pnl-unit" className={labelClass}>{t("PnL entered in")}</label>
                  <select className={selectClass} id="journal-settings-pnl-unit" value={hasCapital || entryPnlUnit !== "PCT" ? entryPnlUnit : "R"} onChange={(e) => setEntryPnlUnit(e.target.value)}>
                    <option value="R">R</option>
                    <option value="USD">{currency || "USD"}</option>
                    <option value="PCT" disabled={!hasCapital}>%</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="journal-settings-rating" className={labelClass}>{t("Trade score shown as")}</label>
                <select className={selectClass} id="journal-settings-rating" value={ratingStyle} onChange={(e) => setRatingStyle(e.target.value)}>
                  <option value="score">{t("Number (0 to 10)")}</option>
                  <option value="stars">{t("Stars (0 to 5)")}</option>
                </select>
              </div>
              {!hasCapital && <p className="text-[11px] leading-4 text-zinc-500">{t("Set a starting capital to enter PnL in % or measure trades against the balance.")}</p>}
            </fieldset>
          )}
        </div>

        {saveError && <p className="text-sm text-destructive">{saveError}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>{t("Cancel")}</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? t("Saving…") : t("Save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
