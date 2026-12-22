import { useRef, useState } from "react";
import { Clock3 } from "lucide-react";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";

const pad = number => String(number).padStart(2, "0");
const QUICK_MINUTES = [0, 15, 30, 45];

/** A 24-hour HH:MM field drawn in the app's style: type the digits, use the arrow keys, or tap a quick minute. */
export default function TimeField({ value = "00:00", onChange, label }) {
  useLanguage();
  const [hour, minute] = value.split(":");
  // While typing, a draft holds the digits; otherwise the field shows the saved value.
  const [typing, setDraft] = useState(null);
  const draft = typing ?? { hour, minute };
  const minuteRef = useRef(null);
  function commit(next) {
    const h = Math.min(23, Math.max(0, Number(next.hour) || 0)), m = Math.min(59, Math.max(0, Number(next.minute) || 0));
    setDraft(null);
    if (pad(h) !== hour || pad(m) !== minute) onChange?.(`${pad(h)}:${pad(m)}`);
  }
  function type(part, text) {
    const digits = text.replace(/\D/g, "").slice(-2);
    const next = { ...draft, [part]: digits };
    setDraft(next);
    if (digits.length === 2) {
      commit(next);
      if (part === "hour") { minuteRef.current?.focus(); minuteRef.current?.select(); }
    }
  }
  function key(part, event) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const step = event.key === "ArrowUp" ? 1 : -1, size = part === "hour" ? 24 : 60;
    commit({ ...draft, [part]: (Number(draft[part]) + step + size) % size });
  }
  const box = "trade-time-part h-10 w-12 rounded-lg border border-transparent text-center text-lg font-semibold tabular-nums outline-none focus:border-primary";
  return <div role="group" aria-label={label} className="trade-date-clock mt-2 flex items-center gap-2 rounded-xl px-2.5 py-1.5">
    <Clock3 aria-hidden="true" className="size-4 shrink-0 text-zinc-400" />
    <div className="flex items-center gap-0.5">
      <input aria-label={t("Hours")} inputMode="numeric" autoComplete="off" maxLength={2} value={draft.hour} onFocus={event => event.target.select()}
        onChange={event => type("hour", event.target.value)} onBlur={() => commit(draft)} onKeyDown={event => key("hour", event)} className={box} />
      <span aria-hidden="true" className="text-lg font-semibold text-zinc-500">:</span>
      <input ref={minuteRef} aria-label={t("Minutes")} inputMode="numeric" autoComplete="off" maxLength={2} value={draft.minute} onFocus={event => event.target.select()}
        onChange={event => type("minute", event.target.value)} onBlur={() => commit(draft)} onKeyDown={event => key("minute", event)} className={box} />
    </div>
    <div className="ml-auto flex gap-1">
      {QUICK_MINUTES.map(quick => <button key={quick} type="button" aria-label={`${t("Minutes")} ${pad(quick)}`} aria-pressed={Number(draft.minute) === quick}
        onClick={() => commit({ ...draft, minute: quick })}
        className="trade-time-chip h-7 rounded-md px-1.5 text-xs tabular-nums">:{pad(quick)}</button>)}
    </div>
  </div>;
}
