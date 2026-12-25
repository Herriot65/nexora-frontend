import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// A real checkbox, invisible but laid exactly over the square drawn in the app's style, so touch,
// keyboard focus and screen readers all land where the trader sees it.
export function Checkbox({ checked, onChange, label, className, title, ...props }) {
  return (
    <label className={cn("group relative inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-ink-secondary", className)} title={title}>
      <input type="checkbox" className="peer absolute left-0 top-1/2 z-[1] m-0 size-5 -translate-y-1/2 cursor-pointer opacity-0 sm:size-[18px]" checked={checked} onChange={onChange} {...props} />
      <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-hairline bg-surface-raised text-primary-foreground transition-all duration-200 group-hover:border-zinc-500 group-active:scale-90 peer-checked:border-primary peer-checked:bg-primary [&>svg]:scale-50 [&>svg]:opacity-0 [&>svg]:transition-all [&>svg]:duration-200 peer-checked:[&>svg]:scale-100 peer-checked:[&>svg]:opacity-100 sm:size-[18px] sm:rounded-[5px] peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background">
        <Check className="size-3" strokeWidth={3} />
      </span>
      {label}
    </label>
  );
}
