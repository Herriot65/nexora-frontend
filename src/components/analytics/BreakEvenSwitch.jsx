import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { cn } from "@/lib/utils";

// A compact on/off switch: the track colour and knob position show the state at a glance.
export default function BreakEvenSwitch({ checked, onChange }) {
  useLanguage();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={t("Include break-even in win rate")}
      onClick={onChange}
      className="group inline-flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1 text-[11px] leading-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-4 w-7 shrink-0 rounded-full border transition-colors duration-200",
          checked
            ? "border-transparent bg-[color-mix(in_srgb,var(--profit)_72%,transparent)]"
            : "border-hairline-strong bg-surface-raised group-hover:border-ink-muted",
        )}
      >
        <span
          className={cn(
            "absolute left-[1px] top-1/2 size-3 -translate-y-1/2 rounded-full shadow-sm transition-transform duration-200 motion-reduce:transition-none",
            checked ? "translate-x-3 bg-surface-card" : "bg-ink-muted",
          )}
        />
      </span>
      <span className={cn("whitespace-nowrap transition-colors", checked ? "text-ink-secondary" : "text-ink-muted")}>{t("Include break-even")}</span>
    </button>
  );
}

