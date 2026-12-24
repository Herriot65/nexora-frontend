// Fills for the outcome rings, in the result bars' green and red. The ring is drawn turned a
// quarter, so x runs top to bottom: strongest at the top, like the equity fill.
export default function RingFills({id,colors}) {
  return <defs>{colors.map((color,index)=><linearGradient key={index} id={`${id}-${index}`} gradientUnits="userSpaceOnUse" x1="112" y1="62" x2="12" y2="62">
    <stop stopColor={color}/><stop offset="1" stopColor={`color-mix(in srgb, ${color} 78%, var(--surface-card))`}/>
  </linearGradient>)}</defs>;
}
