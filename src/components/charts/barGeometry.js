// A bar from the zero line to its value, rounded only at the far end.
export function roundedBarPath(x, zeroY, valueY, width) {
  const up = valueY < zeroY, height = Math.abs(zeroY - valueY);
  const r = Math.max(0, Math.min(width / 2, 3, height));
  if (!r) return `M${x} ${Math.min(zeroY, valueY)}h${width}v${Math.max(height, 0.5)}h${-width}Z`;
  return up
    ? `M${x} ${zeroY}V${valueY + r}Q${x} ${valueY} ${x + r} ${valueY}H${x + width - r}Q${x + width} ${valueY} ${x + width} ${valueY + r}V${zeroY}Z`
    : `M${x} ${zeroY}V${valueY - r}Q${x} ${valueY} ${x + r} ${valueY}H${x + width - r}Q${x + width} ${valueY} ${x + width} ${valueY - r}V${zeroY}Z`;
}
