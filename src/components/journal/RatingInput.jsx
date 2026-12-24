import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Star, X } from "lucide-react";
import { useRef, useState } from "react";

const clamp = (value, max) => Math.max(0, Math.min(max, value));
const round = value => Number(value.toFixed(2));
const snap = (value, step) => round(Math.round(value / step) * step);

/**
 * One rating control in two looks: five stars (half steps) or a 10-step score bar.
 * The value is in the control's own unit: 0 to 5 for stars, 0 to 10 for a score.
 * Custom star fields keep whole stars (halfStars false), because the server stores 1 to 5.
 * Only the chosen look is drawn, so stars never show a bar under them.
 */
export default function RatingInput({ value, onChange, onBlur, onClear, clearLabel, id, label, stars = false, halfStars = true, step = 0.1 }) {
  useLanguage();
  const max = stars ? 5 : 10;
  const rated = value !== "" && value != null;
  // While a finger or the mouse drags, the fill follows it exactly; the saved value is rounded.
  const [drag, setDrag] = useState(null);
  const [hover, setHover] = useState(null); // mouse only: where a click would land
  const area = useRef(null);
  const saved = rated ? clamp(Number(value), max) : 0;
  const current = drag ?? saved;
  const unit = stars ? (halfStars ? 0.5 : 1) : step;
  const at = event => {
    const box = area.current.getBoundingClientRect();
    return clamp(((event.clientX - box.left) / box.width) * max, max);
  };
  const pointer = {
    onPointerDown: event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const raw = at(event), next = Math.max(stars ? unit : 0, snap(stars ? Math.ceil(raw / unit) * unit : raw, unit));
      setDrag(stars ? next : raw);
      onChange(next);
    },
    onPointerMove: event => {
      if (drag == null) {
        if (event.pointerType === "mouse") { const raw = at(event); setHover(Math.max(stars ? unit : 0, snap(stars ? Math.ceil(raw / unit) * unit : raw, unit))); }
        return;
      }
      const raw = at(event), next = Math.max(stars ? unit : 0, snap(stars ? Math.ceil(raw / unit) * unit : raw, unit));
      setDrag(stars ? next : raw);
      if (next !== saved) onChange(next);
    },
    onPointerUp: () => setDrag(null),
    onPointerLeave: () => setHover(null),
    onPointerCancel: () => setDrag(null),
  };
  const preview = drag == null ? hover : null;
  const shownValue = drag != null && !stars ? snap(drag, unit) : preview ?? saved;
  const shown = rated || drag != null || preview != null ? `${Number.isInteger(shownValue) ? shownValue : shownValue.toFixed(1).replace(/\.0$/, "")}` : "—";
  const clear = onClear ?? (() => onChange(null));

  const readout = <div className="flex shrink-0 items-center gap-1.5">
    <output htmlFor={id} data-empty={!rated || undefined} className="whitespace-nowrap text-sm tabular-nums">
      <span className={preview != null ? "font-semibold text-zinc-400" : rated ? "font-semibold text-zinc-100" : "text-zinc-500"}>{shown}</span>
      <span className="text-xs text-zinc-500"> / {max}</span>
    </output>
    {rated && <button type="button" aria-label={clearLabel ?? (label ? t("Clear {label}", { label }) : t("Clear rating"))} onClick={clear}
      className="flex size-6 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 focus-visible:ring-1 focus-visible:ring-zinc-400">
      <X className="size-3.5" aria-hidden="true" />
    </button>}
  </div>;

  if (stars) {
    // Tap or slide across the stars; with half stars the left half of a star gives a half.
    return <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-2" onBlur={onBlur}>
      <div ref={area} id={id} {...pointer} className="flex touch-none select-none items-center" role="group" aria-label={t("Star rating")}>
        {[1, 2, 3, 4, 5].map(star => {
          const fill = clamp(current - star + 1, 1);
          return <button key={star} type="button" aria-label={`${star} / 5`} aria-pressed={rated && current >= star}
            onClick={event => { if (event.detail === 0) onChange(star); }}
            className="group flex h-9 w-7 items-center sm:w-9 justify-center rounded-md focus-visible:ring-1 focus-visible:ring-zinc-400">
            <span className={`relative block size-5 transition-transform duration-150 ${drag != null && Math.ceil(current) === star ? "scale-125" : "group-hover:scale-110"}`} data-rating-star>
              <Star className={`absolute inset-0 size-5 ${preview != null && preview >= star - 0.5 ? "fill-amber-400/25 text-amber-400/60" : "text-zinc-700"}`} strokeWidth={1.5} />
              <span className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden text-amber-400 transition-[width] duration-150 ease-out" data-rating-fill style={{ width: `${fill * 100}%` }}>
                <Star className="absolute left-0 top-0 size-5 fill-current" strokeWidth={1.5} />
              </span>
            </span>
          </button>;
        })}
      </div>
      {readout}
    </div>;
  }

  // Ten segments; dragging moves the fill and the knob with the pointer, the hidden range keeps the arrow keys.
  const percent = (current / 10) * 100;
  return <div className="flex min-h-10 items-center gap-3">
    <div ref={area} {...pointer} className="group relative h-8 min-w-0 flex-1 cursor-pointer touch-none select-none">
      <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 gap-1" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => {
          // With a hover preview, solid green runs to the lower of the two values and faint green to the higher.
          const fill = clamp((preview != null ? Math.min(preview, saved) : current) - index, 1);
          const ghost = preview != null ? clamp(Math.max(preview, saved) - index, 1) : 0;
          return <span key={index} className="relative h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
            {ghost > 0 && <span className="absolute inset-y-0 left-0 bg-primary/30" style={{ width: `${ghost * 100}%` }} />}
            <span className={`absolute inset-y-0 left-0 bg-primary ${drag == null ? "transition-[width] duration-200 ease-out" : ""}`} style={{ width: `${fill * 100}%` }} />
          </span>;
        })}
      </div>
      {(rated || drag != null) && <span aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-zinc-950 shadow-[0_0_0_3px_rgba(0,0,0,0.35)] ${drag == null ? "transition-[left,transform] duration-200 ease-out group-hover:scale-110" : "scale-125"}`}
        style={{ left: `${percent}%` }} />}
      <input id={id} type="range" aria-label={label ?? t("Score")} min="0" max="10" step={step} value={saved}
        onChange={event => onChange(snap(Number(event.target.value), step))} onBlur={onBlur}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
    </div>
    {readout}
  </div>;
}
