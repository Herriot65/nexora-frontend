Current follow-up: [softer curve and green](../equity-soft/README.md). These screenshots are retained as the before comparison.

# Equity detail refinement

Current source: `7e56e12` on `feat/phase-a-foundation`. All screenshot data is synthetic; no production data was used. [Implementation report](../../CHECKPOINT_4_ROUNDED_EQUITY.md). Existing draft PRs #6/#3 remain unmerged and undeployed; product visual acceptance remains open.

## Before and after — same 96 trades

[Before: no outline and rounded dense connector](../equity-rounded/individual-dashboard-dark-1440-equity.png)

![After: visible 1.5px outline, dense linear connector, R summary and actual point dates](individual-dashboard-dark-1440-equity.png)

[Light desktop](individual-dashboard-light-1440-equity.png) · [Dark mobile](individual-dashboard-dark-390-equity.png) · [Light mobile](individual-dashboard-light-390-equity.png) · [320px](individual-dashboard-dark-320-equity.png).

The 96-trade individual curve has its existing baseline plus 96 observations and therefore uses linear segments. The 12-bucket global curve below retains midpoint-cubic interpolation. No observations are discarded. Both use the same 1.5px outline over the supplied fixed-frame gradient. Global maximum drawdown in the subtitle is the exact backend trade-level scalar, never calculated from coarse chart buckets.

![Global normalized R, exact R summary, date labels at actual observation positions](global-analytics-dark-1440-equity.png)

[Global light mobile](global-analytics-light-390-equity.png) · [Restored Dashboard neighbors](dashboard-dark-1440-layout.png) · [Restored Analytics neighbors](analytics-dark-1440-layout.png). No monthly bar chart was reintroduced.

## Edge cases

[Negative individual performance](negative-1-dark-390.png) · [Single individual trade with money display and R subtitle](single-1-dark-390.png) · [Single global observation: one marker and one date](single-all-dark-390.png) · [Empty global scope](empty-all-light-390.png).

A single individual trade retains the existing pre-trade zero baseline. A single global bucket receives one marker, with no invented second record. Empty data stays empty; real zero remains valid. Tick indices are unique and each label's x coordinate equals its observation's actual x coordinate, including first/last dates. Charts retain observation-index spacing rather than a continuous calendar scale.

## Executed validation

- [Ten configured frontend test files pass](results/unit.txt), including seven geometry checks; [lint](results/lint.txt) and [production build](results/build.txt) pass. Largest chunk remains approximately 414KB; no dependency changes.
- [32 responsive scope/page/theme views](results/browser.txt), at 320/390/768/1440px, and [unchanged KPI/status/table values](results/value-comparison.json) versus the preceding delivery. [View metadata](results/manifest.json).
- [Edge-case browser checks](results/edges.txt): 28 negative/empty/single/zero/density combinations plus 320/768/1440px sweeps, in light/dark. Assertions include C/L threshold, 1.5px line, endpoints/date alignment, R subtitle under monetary display, single marker and no overflow. [Detailed results](results/edge-cases.json).
- [Positive/negative/mixed/missing/empty/truncated scenarios](results/scenarios.txt), real emulated touch tooltips and currency/unavailable-state integrity pass.
- [Real built frontend → Django → isolated PostgreSQL](results/real.txt) passes without API response mocks, including financial totals, scope/history, origin-aware CRUD/custom fields/MT5 import, timezone/locale and second-user isolation.

Screenshots were visually inspected. Physical Safari/iOS remains untested. Backend financial/runtime/API/model/migration code is unchanged; the full backend suite was not rerun. Existing 21 Coach failures, cloud-draft synchronization failure and legacy theme-fixture failure remain Checkpoint 5 debt; none is claimed fixed.
