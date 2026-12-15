# Checkpoint 4 review gallery

**Superseded:** the added monthly bar chart was a misinterpretation and has been removed. [Current equity-only correction](../equity-only/README.md). Do not use this historical gallery as the current application layout.
**Historical first delivery:** the product owner requested a visual revision. [View the current reference-alignment screenshots](../checkpoint-4-reference/README.md). Technical verification below did not constitute product visual approval.

All data is synthetic. Before: unchanged frontend `a5d5677`. After: `95bc1d7`. The same 126 mixed results, dates, journal, scope, filters, theme and viewport are used for each pair. Individual Analytics uses All time so both years and monthly cells appear. Global visual fixtures are not the financial acceptance test; the real Django/PostgreSQL suite is separate.

## Full views

| View | Before | After |
|---|---|---|
| individual-dashboard-dark-1440 | [Before](before/individual-dashboard-dark-1440.png) | [After](after/individual-dashboard-dark-1440.png) |
| individual-dashboard-light-390 | [Before](before/individual-dashboard-light-390.png) | [After](after/individual-dashboard-light-390.png) |
| individual-analytics-dark-1440 | [Before](before/individual-analytics-dark-1440.png) | [After](after/individual-analytics-dark-1440.png) |
| individual-analytics-light-390 | [Before](before/individual-analytics-light-390.png) | [After](after/individual-analytics-light-390.png) |
| global-dashboard-dark-1440 | [Before](before/global-dashboard-dark-1440.png) | [After](after/global-dashboard-dark-1440.png) |
| global-dashboard-light-390 | [Before](before/global-dashboard-light-390.png) | [After](after/global-dashboard-light-390.png) |
| global-analytics-dark-1440 | [Before](before/global-analytics-dark-1440.png) | [After](after/global-analytics-dark-1440.png) |
| global-analytics-light-390 | [Before](before/global-analytics-light-390.png) | [After](after/global-analytics-light-390.png) |
| individual-analytics-light-1440 | [Before](before/individual-analytics-light-1440.png) | [After](after/individual-analytics-light-1440.png) |
| individual-analytics-dark-390 | [Before](before/individual-analytics-dark-390.png) | [After](after/individual-analytics-dark-390.png) |

## Equity and drawdown: 390px dark

| Before | After |
|---|---|
| ![Before](before/individual-analytics-dark-390-curve.png) | ![After](after/individual-analytics-dark-390-curve.png) |

## Chart close-ups

| View | Before | After |
|---|---|---|
| individual-analytics-dark-390-curve.png | [Before](before/individual-analytics-dark-390-curve.png) | [After](after/individual-analytics-dark-390-curve.png) |
| individual-analytics-dark-390-monthly.png | [Before](before/individual-analytics-dark-390-monthly.png) | [After](after/individual-analytics-dark-390-monthly.png) |
| individual-analytics-light-1440-curve.png | [Before](before/individual-analytics-light-1440-curve.png) | [After](after/individual-analytics-light-1440-curve.png) |
| individual-analytics-light-1440-monthly.png | [Before](before/individual-analytics-light-1440-monthly.png) | [After](after/individual-analytics-light-1440-monthly.png) |
| individual-breakdown-dark-390.png | [Before](before/individual-breakdown-dark-390.png) | [After](after/individual-breakdown-dark-390.png) |
| individual-breakdown-light-1440.png | [Before](before/individual-breakdown-light-1440.png) | [After](after/individual-breakdown-light-1440.png) |
| individual-distribution-dark-390.png | [Before](before/individual-distribution-dark-390.png) | [After](after/individual-distribution-dark-390.png) |
| individual-distribution-light-1440.png | [Before](before/individual-distribution-light-1440.png) | [After](after/individual-distribution-light-1440.png) |
| individual-analytics-dark-320-curve.png | [Before](before/individual-analytics-dark-320-curve.png) | [After](after/individual-analytics-dark-320-curve.png) |
| individual-analytics-light-768-curve.png | [Before](before/individual-analytics-light-768-curve.png) | [After](after/individual-analytics-light-768-curve.png) |

## Edge states and validation

[Negative light curve and touch tooltip](scenarios/negative-light-390-curve.png) · [Mixed dark curve](scenarios/mixed-dark-390-curve.png) · [Missing data](scenarios/missing-dark-390.png) · [Empty data](scenarios/empty-light-390.png) · [Truncated dark curve](scenarios/truncated-dark-390-curve.png).

[Scenario results](scenarios/results.json) · [32-view numeric comparison](results/value-comparison.json) · [real Django/PostgreSQL writes and result](results/real-api-result.json) · [query counts](results/query-counts.txt) · [complete capture index](capture-index.json).

The complete generated matrix remains in `artifacts/checkpoint-4` in the execution workspace. This gallery commits representative full pages, close-ups, edge states and manifests so review does not depend on that workspace or copying a report. `tests/chart-review-browser.mjs` reproduces all four widths (320, 390, 768, 1440) and both themes. Narrow monthly grids deliberately scroll inside their card; the page itself does not overflow.

[Full backend failure-name summary](results/backend-full-summary.txt) · [Legacy theme failure](results/legacy-theme-current.txt) · [Same failure on unchanged baseline](results/legacy-theme-baseline.txt).
