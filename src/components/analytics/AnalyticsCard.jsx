import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { cn } from "@/lib/utils";

export default function AnalyticsCard({ className, children }) {
  useLanguage();
  return (
    <section
      className={cn(
        "analytics-card min-w-0 overflow-hidden rounded-xl border border-hairline bg-surface-card",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeading({ title, detail, action, className }) {
  useLanguage();
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 px-4 pt-4 min-[900px]:px-5 min-[900px]:pt-5",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[14px] font-medium leading-5 tracking-[-0.02em] text-ink">{t(title)}</h2>
        {detail && <p className="mt-1.5 text-[12px] leading-5 text-ink-muted">{t(detail)}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SegmentedControl({ options, value, onChange, className, label }) {
  useLanguage();
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-hairline bg-surface-page p-0.5",
        className,
      )}
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onKeyDown={(event) => {
              if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                const current = options.findIndex((item) => item.value === option.value);
                const next =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? options.length - 1
                      : (current + (event.key === "ArrowRight" ? 1 : -1) + options.length) %
                        options.length;
                onChange(options[next].value);
                event.currentTarget.parentElement.children[next].focus();
              }
            }}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-7 rounded-md px-2.5 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              active
                ? "bg-surface-raised text-primary shadow-sm ring-1 ring-inset ring-hairline-strong"
                : "text-ink-secondary hover:text-ink",
            )}
          >
            {t(option.label)}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyChart({ children, className }) {
  useLanguage();
  return (
    <div
      className={cn(
        "flex h-full min-h-[120px] items-center justify-center px-6 text-center text-[11px] text-ink-muted",
        className,
      )}
    >
      {children}
    </div>
  );
}
