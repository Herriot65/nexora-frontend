# Equity curve restyle (smooth reference look)

Requested by the user on 2026-12-21: bring the equity curve up to the supplied reference
(smooth green gradient area, quiet axes, one clear zero baseline), then bring the drawdown
panel into the same style.

What changed, for the individual SVG card and the global Recharts chart:

- Every density now uses the monotone connector. Dense series (more observations than
  about one per 8 px of plot width, minimum 24) are drawn through a subset of recorded
  observations chosen with Largest-Triangle-Three-Buckets. The first and last observations
  and each run's highest and lowest observations are always kept; nothing is averaged or
  invented, and missing values still split the curve. This supersedes the earlier
  "linear segments above 60 observations" rule.
- Inspection, tooltips, readouts, KPIs and drawdown still read every recorded trade. The
  inspection marker sits on the recorded value, so on dense phone-width curves it can sit a
  few pixels off the drawn edge.
- The 1.5 px / 48% outline is removed: the edge path stays (1 px, `--equity-edge`) but is
  transparent in both themes, so the fill alone defines the shape, as in the reference.
- The gradient is anchored to the curve's peak with a mid stop, using colours sampled from the reference (`#2a583d` through `#1e392b` at 40% to `#141f1a`), and a soft but solid green in light mode (`#98c6a7` to `#e6f2e9`).
- The individual y frame rounds up to the next labelled step, so the curve has headroom under
  a top label, as in the reference. The zero baseline is brighter and 1.5 px.

Drawdown panel (individual analytics card): the jagged red outline is replaced by a soft red
gradient area (`--drawdown-fill-shallow` to `--drawdown-fill-deep`, anchored to the deepest
point) drawn with the same recorded-point thinning and monotone curve, so the curve never rises
above zero. The deepest trade is always kept, marked with a dot and labelled with its value.
The -5R/-10R guides are fainter (45%). Drawdown values, KPIs and inspection are unchanged.

Screenshots were produced by rendering the real component statically (no browser was
available in the authoring environment); the Playwright suites were updated but not run.
