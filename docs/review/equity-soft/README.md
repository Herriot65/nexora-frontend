# Softer equity flow and green

Source: `c8ec2ae`, on the existing `feat/phase-a-foundation` branch. Sample screenshots use the same fixed synthetic 96-trade dataset as the prior delivery. [Implementation and financial safeguards](../../CHECKPOINT_4_ROUNDED_EQUITY.md).

## Dense individual equity — before and after

[Before: prominent boundary](../equity-detail/individual-dashboard-dark-1440-equity.png)

![After: subdued green outline and softer fill](individual-dashboard-dark-1440-equity.png)

The requested 1.5px line is retained at 48% opacity, using desaturated equity-specific green/loss colors. Dark green fades from #28563a to #121b16; light mode uses a pale green. More than 60 plotted observations retain the requested linear segments. Genuine trade-to-trade peaks/dips remain visible; no averaging, blur or data removal is used to hide them.

[Light desktop](individual-dashboard-light-1440-equity.png) · [Dark mobile](individual-dashboard-dark-390-equity.png) · [Light mobile](individual-dashboard-light-390-equity.png) · [320px](individual-dashboard-dark-320-equity.png).

## Short series — natural slopes rather than repeated flat tangents

[Before: midpoint cubic flattening at each observation](../equity-detail/global-analytics-dark-1440-equity.png)

![After: monotone X flows through every observation without artificial ripples or overshoot](global-analytics-dark-1440-equity.png)

Up to 60 observations use shape-preserving monotone X instead of horizontal tangents at every point. A constant-slope run stays straight rather than repeatedly easing flat. The individual helper matches Recharts monotoneX for tested rising, falling, flat, sign-crossing and uneven-slope samples. Segment bounds and every endpoint are preserved. Global buckets remain buckets; exact trade-level maximum drawdown is still a separate backend scalar. No financial calculations are based on the displayed interpolation.

[Light desktop](global-analytics-light-1440-equity.png) · [Dark mobile](global-analytics-dark-390-equity.png) · [Original Dashboard neighbors](dashboard-dark-1440-layout.png) · [Original Analytics neighbors](analytics-dark-1440-layout.png).

## Executed validation

- [Ten configured frontend test files pass](results/unit.txt), including eight geometry checks; [lint](results/lint.txt) and [production build](results/build.txt) pass. Largest JS chunk remains about 414KB; no new dependencies.
- [32 scope/page/theme/width views](results/browser.txt) at 320/390/768/1440px, with [identical KPI/status/table values](results/value-comparison.json) versus the prior delivery. [View metadata](results/manifest.json). Original neighbors restored, no monthly bar reintroduced, touch/keyboard and no overflow verified.
- [28 edge-case combinations plus width sweeps](results/edges.txt): negative, empty, single, zero, 60/61 threshold, 1.5px line/48% opacity, exact date positions and R subtitle under money display. [Detailed cases](results/edge-cases.json).
- [Real built frontend → Django → isolated PostgreSQL](results/real.txt) passes without API response mocks: 53% weighted outcomes/6R, currencies, filters/history, origin-aware CRUD/custom fields/MT5 import, locale/timezone and user isolation.
- [Mixed/missing/empty/truncated and touch scenarios](results/scenarios.txt) pass with separate currencies and unavailable global percentages intact.

[Negative mobile](negative-1-dark-390.png) · [Single-trade money display with R subtitle](single-1-dark-390.png) · [Empty global scope](empty-all-light-390.png).

Screenshots were visually inspected in both themes. Physical Safari/iOS remains untested; product visual acceptance remains open. Existing Coach/cloud-draft/legacy-theme fixture debt remains Checkpoint 5 work, with no assertions weakened or fix claimed. No backend runtime/API/model/migration changes. Both existing draft PRs remain unmerged and undeployed.

The full backend suite was not rerun for this frontend rendering follow-up; previous 21 Coach failures remain historical debt.
