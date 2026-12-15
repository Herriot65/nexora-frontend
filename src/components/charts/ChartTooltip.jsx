export default function ChartTooltip({title, children}) {
  return <div className="max-w-[min(240px,75vw)] rounded-md border border-hairline-strong bg-surface-card px-3 py-2 text-[11px] leading-5 text-ink tabular-nums">
    <p className="text-ink-muted">{title}</p>{children}
  </div>;
}
