import { PopoverContent } from "./popover";

export default function AnchoredPickerContent({ ref, title, children, className = "", hideTitle = false, ...props }) {
  return (
    <PopoverContent
      ref={ref}
      side="bottom"
      align="start"
      sideOffset={8}
      collisionPadding={12}
      className={`z-[90] flex max-h-[min(75dvh,640px,var(--radix-popover-content-available-height))] w-[min(320px,calc(100vw-24px))] min-w-0 flex-col gap-2 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-zinc-100 shadow-2xl ${className}`}
      {...props}
    >
      {hideTitle ? <p className="sr-only">{title}</p> : <div className="shrink-0 select-none text-center">
        <div aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-full bg-zinc-600" />
        <p className="text-sm font-semibold uppercase tracking-wide">{title}</p>
      </div>}
      {children}
    </PopoverContent>
  );
}
