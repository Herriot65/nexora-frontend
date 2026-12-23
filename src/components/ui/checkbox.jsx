import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// A real checkbox, invisible but laid exactly over the square drawn in the app's style, so touch,
// keyboard focus and screen readers all land where the trader sees it.
export function Checkbox({ checked, onChange, label, className, title, ...props }) {
  return (
    <label className={cn("group relative inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-ink-secondary", className)} title={title}>
      <input type="checkbox" className="peer absolute left-0 top-1/2 m-0 size-[18px] -translate-y-1/2 cursor-pointer opacity-0" checked={checked} onChange={onChange} {...props} />
      <span aria-hidden="true" className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-hairline bg-surface-raised text-transparent transition-colors group-hover:border-zinc-500 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background">
        <Check className="size-3" strokeWidth={3} />
      </span>
      {label}
    </label>
  );
}
