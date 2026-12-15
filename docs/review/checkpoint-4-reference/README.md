# Revised equity and monthly performance

**Superseded:** the added monthly bar chart was a misinterpretation and has been removed. [Current equity-only correction](../equity-only/README.md). Do not use this historical gallery as the current application layout.
This revision follows the product feedback that the first delivery did not resemble the reference sufficiently. **Visual acceptance is open.** The comparison uses identical synthetic source trades on both versions; the curve is not traced from the supplied image.

## Current desktop — dark

![Revised equity area and monthly bars](after/individual-dashboard-dark-1440-pair.png)

[Previous chart row, same data and viewport](before/individual-dashboard-dark-1440-pair.png) · [Full revised Dashboard](after/individual-dashboard-dark-1440.png)

## Current desktop — light

![Revised charts in light mode](after/individual-dashboard-light-1440-pair.png)

[Previous light chart row](before/individual-dashboard-light-1440-pair.png)

## Current mobile

![Revised chart stack on mobile](after/individual-dashboard-dark-390-pair.png)

[Before mobile](before/individual-dashboard-dark-390-pair.png) · [Light mobile](after/individual-dashboard-light-390-pair.png) · [320px](after/individual-dashboard-dark-320-pair.png) · [768px](after/individual-dashboard-dark-768-pair.png)

## Other scopes and pages

[Global Dashboard](after/global-dashboard-dark-1440-pair.png) · [Global Analytics](after/global-analytics-dark-1440-pair.png) · [Global mobile](after/global-analytics-light-390-pair.png) · [Individual Analytics](after/individual-analytics-dark-1440-pair.png) · [Individual Analytics mobile](after/individual-analytics-light-390-pair.png).

All 32 scope/page/theme/width views preserve KPI/status/table values: [comparison](results/value-comparison.json), [before manifest](before/manifest.json), [after manifest](after/manifest.json). The after suite also verifies independently specified monthly totals, positive/negative zero-line geometry, monetary-unit values, touch inspection and French refresh labels. [Real Django/PostgreSQL workflow](results/real.txt) passes without API response mocks. [Full revision details](../../CHECKPOINT_4_VISUAL_REVISION.md).

Before: `dde43fc`. After: source commit `72d59d4`. Tests: `tests/chart-reference-browser.mjs` and `chart-reference-fixtures.mjs`. All 96 records are synthetic test trades, never production journal data. Individual monthly bars keep entry-month semantics; global bars use closing months. The global curve uses existing monthly buckets and is labelled normalized R. Financial definitions remain unchanged.
