import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// A real checkbox kept for keyboard, screen readers and forms, drawn in the app's style.
export function Checkbox({ checked, onChange, label, className, title, ...props }) {
  return (
    <label className={cn("group inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-ink-secondary", className)} title={title}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} {...props} />
      <span aria-hidden="true" className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-hairline bg-surface-raised text-transparent transition-colors group-hover:border-zinc-500 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background">
        <Check className="size-3" strokeWidth={3} />
      </span>
      {label}
    </label>
  );
}
