// Soft vertical fills for result bars, in the same green and red family as the equity
// and drawdown charts (a step brighter, since bars are thin): strongest at the tip.
export default function BarGradients({id}) {
  return <defs>
    <linearGradient id={`${id}-gain`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--bar-gain-tip)"/><stop offset="1" stopColor="var(--bar-gain-base)"/></linearGradient>
    <linearGradient id={`${id}-loss`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--bar-loss-base)"/><stop offset="1" stopColor="var(--bar-loss-tip)"/></linearGradient>
    <linearGradient id={`${id}-neutral`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--bar-neutral)"/><stop offset="1" stopColor="var(--bar-neutral)"/></linearGradient>
  </defs>;
}
