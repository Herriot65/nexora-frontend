import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Star, X } from "lucide-react";

const clamp = (value, max) => Math.max(0, Math.min(max, value));
const round = value => Number(value.toFixed(2));

/**
 * One rating control in two looks: five stars (half steps) or a 10-step score bar.
 * The value is in the control's own unit: 0 to 5 for stars, 0 to 10 for a score.
 * Custom star fields keep whole stars (halfStars false), because the server stores 1 to 5.
 * Only the chosen look is drawn, so stars never show a bar under them.
 */
export default function RatingInput({ value, onChange, onBlur, onClear, clearLabel, id, label, stars = false, halfStars = true }) {
  useLanguage();
  const max = stars ? 5 : 10;
  const rated = value !== "" && value != null;
  const current = rated ? clamp(Number(value), max) : 0;
  const shown = rated ? `${Number.isInteger(current) ? current : current.toFixed(1).replace(/\.0$/, "")}` : "—";
  const clear = onClear ?? (() => onChange(null));

  const readout = <div className="flex shrink-0 items-center gap-1.5">
    <output htmlFor={id} data-empty={!rated || undefined} className="whitespace-nowrap text-sm tabular-nums">
      <span className={rated ? "font-semibold text-zinc-100" : "text-zinc-500"}>{shown}</span>
      <span className="text-xs text-zinc-500"> / {max}</span>
    </output>
    {rated && <button type="button" aria-label={clearLabel ?? (label ? t("Clear {label}", { label }) : t("Clear rating"))} onClick={clear}
      className="flex size-6 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 focus-visible:ring-1 focus-visible:ring-zinc-400">
      <X className="size-3.5" aria-hidden="true" />
    </button>}
  </div>;

  if (stars) {
    // Tapping the left half of a star sets a half star.
    const pick = (event, star) => {
      const box = event.currentTarget.getBoundingClientRect();
      const half = halfStars && event.clientX && event.clientX - box.left < box.width / 2;
      onChange(round(half ? star - 0.5 : star));
    };
    return <div className="flex min-h-10 items-center justify-between gap-3" onBlur={onBlur}>
      <div id={id} className="flex items-center gap-0.5" role="group" aria-label={t("Star rating")}>
        {[1, 2, 3, 4, 5].map(star => {
          const fill = clamp(current - star + 1, 1);
          return <button key={star} type="button" aria-label={`${star} / 5`} aria-pressed={rated && current >= star}
            onClick={event => pick(event, star)}
            className="group flex size-9 items-center justify-center rounded-md transition-transform hover:scale-110 focus-visible:ring-1 focus-visible:ring-zinc-400">
            <span className="relative block size-5" data-rating-star>
              <Star className="absolute inset-0 size-5 text-zinc-700 group-hover:text-zinc-500" strokeWidth={1.5} />
              <span className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden text-amber-400" data-rating-fill style={{ width: `${fill * 100}%` }}>
                <Star className="absolute left-0 top-0 size-5 fill-current" strokeWidth={1.5} />
              </span>
            </span>
          </button>;
        })}
      </div>
      {readout}
    </div>;
  }

  // Ten segments with an invisible range input on top, so a tap, a drag or the arrow keys all work.
  return <div className="flex min-h-10 items-center gap-3">
    <div className="relative h-6 min-w-0 flex-1">
      <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 gap-1" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => {
          const fill = clamp(current - index, 1);
          return <span key={index} className="relative h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
            <span className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-150" style={{ width: `${fill * 100}%` }} />
          </span>;
        })}
      </div>
      <input id={id} type="range" aria-label={label ?? t("Score")} min="0" max="10" step="0.5" value={current}
        onChange={event => onChange(round(Number(event.target.value)))} onBlur={onBlur}
        className="rating-range absolute inset-0 h-full w-full cursor-pointer opacity-0" />
    </div>
    {readout}
  </div>;
}
