Current follow-up: [1.5px outline, adaptive density, R summary and exact date positions](../equity-detail/README.md). The screenshots below are retained as the before comparison.

# Equity using the supplied rounded component

The user's midpoint cubic and fixed plot-space gradient are applied to the existing equity views. Original panels stay in place; no monthly bar chart is added. Product visual review remains open.

## Current individual equity

![Rounded equity using the supplied colors and gradient](individual-dashboard-dark-1440-equity.png)

[Previous linear rendering with the same trades](../equity-only/individual-dashboard-dark-1440-equity.png) · [Light mode](individual-dashboard-light-1440-equity.png) · [Dark mobile](individual-dashboard-dark-390-equity.png) · [Light mobile](individual-dashboard-light-390-equity.png) · [320px](individual-dashboard-dark-320-equity.png).

## Global normalized R

![The equivalent Recharts bumpX connector and fixed-frame gradient](global-analytics-dark-1440-equity.png)

[Restored Dashboard layout](dashboard-dark-1440-layout.png) · [Restored Analytics layout](analytics-dark-1440-layout.png).

The curve passes through every observed point. Connector rounding is monotone inside each segment and cannot create overshoot/new peaks or troughs; five new geometry checks cover this and equality with Recharts. Financial metrics remain based on the original records, never the interpolated shape. Null gaps remain gaps. Drawdown stays unchanged. [Implementation and safe adaptations](../../CHECKPOINT_4_ROUNDED_EQUITY.md).

[32-view numerical comparison](results/value-comparison.json) · [Browser results](results/browser.txt) · [Unit suite including geometry checks](results/unit.txt) · [Real Django/PostgreSQL acceptance](results/real.txt) · [All view metadata](results/manifest.json).

Source: `5331424`, on the existing `feat/phase-a-foundation` branch. All screenshot data is synthetic test data from the same 96 source trades as the previous delivery. Existing draft PRs #6/#3 are retained, with no merge or deployment.
