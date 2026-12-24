import { cn } from "@/lib/utils";

// An on/off switch in the app's style. The real checkbox stays in the page for keyboard and screen readers.
export function Switch({ checked, onChange, label, className, disabled, id }) {
  return (
    <label htmlFor={id} className={cn("group flex cursor-pointer select-none items-center justify-between gap-3 text-[13px] text-zinc-200", disabled && "cursor-not-allowed opacity-60", className)}>
      {label && <span>{label}</span>}
      <input id={id} type="checkbox" role="switch" aria-checked={!!checked} checked={!!checked} disabled={disabled} onChange={event => onChange?.(event.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full bg-zinc-700 transition-colors duration-200 peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background sm:h-[18px] sm:w-8 [&>span]:peer-checked:translate-x-4 sm:[&>span]:peer-checked:translate-x-[14px]">
        <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out sm:size-[14px]" />
      </span>
    </label>
  );
}
