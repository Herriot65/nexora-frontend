import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/i18n/useLanguage";
import { translate as t } from "@/i18n/language";
import { getUserTimezone } from "@/lib/timezone";
import { useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import CoachConfiguration from "./CoachConfiguration";
import { TASK_TEMPLATES, defaultConfiguration, fieldClass, localDate, apiError, scheduleSummary, configurationError } from "./coachConfiguration.js";
import { saveCoachTask } from "@/api/coach.api";

export default function CoachTaskDialog({ journalId, task, seed, onClose, onSaved }) {
  useLanguage();
  const [value, setValue] = useState(() => task || {
    title: seed?.title || "", instructions: seed?.instructions || "",
    configuration: { ...defaultConfiguration(), ...seed?.configuration, period: seed?.configuration?.period === "custom" ? "week" : seed?.configuration?.period || "week", trade_id: undefined },
    frequency: "weekly", start_date: localDate(seed?.configuration?.timezone || getUserTimezone()), local_time: "18:00", timezone: seed?.configuration?.timezone || getUserTimezone(), enabled: true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [template, setTemplate] = useState("");
  const set = (key, next) => setValue(previous => ({ ...previous, [key]: next }));
  function applyTemplate(id) {
    setTemplate(id);
    const item = TASK_TEMPLATES.find(option => option.id === id);
    if (item) setValue(previous => ({ ...previous, title: t(item.title), instructions: t(item.instructions), frequency: item.frequency, local_time: item.local_time, configuration: { ...previous.configuration, ...item.configuration, trade_status: "all" } }));
  }
  async function save(event) {
    event.preventDefault();
    const invalid = configurationError(value.configuration);
    if (invalid) { setError(invalid); return; }
    setBusy(true); setError("");
    try {
      const { instructions, configuration, frequency, start_date, local_time, timezone, enabled } = value;
      const title = value.title.trim() || instructions.trim().slice(0, 60) || t("My coaching task");
      await saveCoachTask(journalId, { title, instructions, configuration, frequency, start_date, local_time, timezone, enabled }, task?.id);
      onSaved(); onClose();
    } catch (err) { setError(apiError(err)); } finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}><DialogContent className="coach-dialog sm:max-w-xl"><DialogHeader><DialogTitle className="flex items-center gap-2"><CalendarClock className="size-5 text-primary" />{task ? t("Edit coaching task") : t("Schedule a coaching task")}</DialogTitle><DialogDescription>{t("Choose what your coach does and when it runs.")}</DialogDescription></DialogHeader>
    <form onSubmit={save} className="space-y-4">
      {!task && <label className="block text-xs font-medium">{t("Start with a template")}<select aria-label={t("Start with a template")} className={`${fieldClass} mt-2`} value={template} onChange={e => applyTemplate(e.target.value)}><option value="">{t("Custom task")}</option>{TASK_TEMPLATES.map(item => <option key={item.id} value={item.id}>{t(item.title)}</option>)}</select></label>}
      <section className="space-y-4 rounded-xl border border-border/70 p-4" aria-label={t("Task instructions")}>
        <label className="block text-xs font-medium">{t("Task name")}<input maxLength={100} className={`${fieldClass} mt-2`} value={value.title} onChange={e => set("title", e.target.value)} placeholder={t("e.g. Morning trading review")} /><span className="mt-1 block font-normal text-muted-foreground">{t("A short name to recognize this task later.")}</span></label>
        <label className="block text-xs font-medium">{t("What should the coach do?")}<textarea required rows={3} maxLength={4000} className={`${fieldClass} mt-2 resize-y`} value={value.instructions} onChange={e => set("instructions", e.target.value)} placeholder={t("e.g. Ask me three questions to prepare for my session.")} /></label>
      </section>
      <fieldset className="space-y-3 rounded-xl border border-border/70 p-4">
        <legend className="px-1 text-xs font-medium">{t("When should it run?")}</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-xs font-medium">{t("Repeat")}<select aria-label={t("Repeat")} className={`${fieldClass} mt-2`} value={value.frequency} onChange={e => set("frequency", e.target.value)}><option value="once">{t("Once")}</option><option value="daily">{t("Daily")}</option><option value="weekly">{t("Weekly")}</option><option value="monthly">{t("Monthly")}</option></select></label>
        <label className="text-xs font-medium">{value.frequency === "once" ? t("Date") : t("Start date")}<input type="date" required className={`${fieldClass} mt-2`} value={value.start_date} onChange={e => set("start_date", e.target.value)} /></label>
        <label className="text-xs font-medium">{t("Time")}<input type="time" required className={`${fieldClass} mt-2`} value={value.local_time} onChange={e => set("local_time", e.target.value)} /></label>
        </div>
        <div className="rounded-lg bg-primary/5 px-3 py-2"><p className="break-words text-xs leading-5 text-muted-foreground">{scheduleSummary(value)}</p></div>
      </fieldset>
      <details className="rounded-xl border border-border p-3"><summary className="cursor-pointer text-xs font-medium">{t("Advanced options")}</summary><div className="mt-4 space-y-4"><label className="text-xs font-medium">{t("Timezone")}<input required maxLength={64} className={`${fieldClass} mt-2`} value={value.timezone} onChange={e => set("timezone", e.target.value)} list="coach-timezones" /><datalist id="coach-timezones">{["UTC", "America/New_York", "America/Chicago", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Dubai", "Asia/Tokyo", "Australia/Sydney"].map(zone => <option key={zone} value={zone} />)}</datalist></label><CoachConfiguration scheduled value={value.configuration} onChange={next => set("configuration", next)} /><Switch className="justify-start text-xs" checked={value.enabled} onChange={enabled => set("enabled", enabled)} label={t("Enable task")} /></div></details>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><Button variant="outline" type="button" disabled={busy} onClick={onClose}>{t("Cancel")}</Button><Button disabled={busy} type="submit">{busy && <Loader2 className="size-4 animate-spin" />}{t("Save task")}</Button></div>
    </form>
  </DialogContent></Dialog>;
}
