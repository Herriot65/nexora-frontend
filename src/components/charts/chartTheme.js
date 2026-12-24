// Paint conventions only. Financial values and eligibility stay in existing services.
export const chartTheme = Object.freeze({
  profit: 'var(--profit)', loss: 'var(--loss)', neutral: 'var(--ink-muted)',
  grid: 'var(--hairline)', baseline: 'var(--hairline-strong)',
  line: 1.5, drawdownLine: 1.1, drawdownOpacity: 0.065,
  equityProfit: 'var(--equity-profit)', equityLoss: 'var(--equity-loss)',
  // Outcome marks (rings, status bars, legends) share the result bars' green and red.
  win: 'var(--bar-gain-tip)', lose: 'var(--bar-loss-tip)', even: 'var(--bar-neutral)', open: 'var(--bar-open)',
  areaTop: 'var(--equity-fill-top)', areaMid: 'var(--equity-fill-mid)', areaBottom: 'var(--equity-fill-bottom)',
  lossAreaTop: 'var(--equity-loss-fill-top)', lossAreaBottom: 'var(--equity-loss-fill-bottom)',
  outlineOpacity: 0.48, edge: 1, baselineWidth: 1.5, equityEdge: 'var(--equity-edge)', equityLossEdge: 'var(--equity-loss-edge)', equityBaseline: 'var(--equity-baseline)',
  drawdownShallow: 'var(--drawdown-fill-shallow)', drawdownDeep: 'var(--drawdown-fill-deep)', drawdownMark: 'var(--drawdown-mark)', drawdownGridOpacity: 0.45,
  axisSize: 10, activeRadius: 2.5, barOpacity: 0.65,
});
// Preserve the existing heatmap scaling; constrain paint to a quiet, readable tint.
export function chartHeatmapTone(tone, token) {
  if (tone.intensity === 0) return tone;
  if (tone.background.includes("--ink-muted")) token = "ink-muted";
  // Wins and losses use the result bars' green and red, like every other chart.
  const paint = token === "profit" ? "bar-gain-tip" : token === "loss" ? "bar-loss-tip" : null;
  const share = paint ? 14 + tone.intensity * 46 : 8 + tone.intensity * 20;
  return {background:`color-mix(in srgb, var(--${paint ?? token}) ${share}%, var(--surface-card))`,color:'var(--ink)'};
}
