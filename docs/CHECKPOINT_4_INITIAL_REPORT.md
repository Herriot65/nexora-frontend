# Historical initial Checkpoint 4 delivery

Superseded by [the consolidated report](CHECKPOINT_4_REPORT.md). Retained for audit and initial measurements only; do not use its visual specifications as current guidance.

# Phase A — Checkpoint 4: Professional data visualization

**Superseded visual treatment:** the monthly bar feature was a misinterpretation and has been removed. [Current equity-only correction and screenshots](CHECKPOINT_4_EQUITY_CORRECTION.md). The records below are historical, not instructions to reintroduce it.
**Current status:** revised following product visual feedback. See [the reference-alignment revision](CHECKPOINT_4_VISUAL_REVISION.md) for current charts and screenshots. Visual acceptance remains open; the initial delivery record below is retained as history.

Date: 2026-12-04. Implemented and visually reviewed; ready for Checkpoint 5 stabilization. Phase A as a whole is not complete. Both repositories remain on `feat/phase-a-foundation`, targeting main through existing draft [frontend PR #6](https://github.com/Herriot65/tradetrack-frontend/pull/6) and [backend PR #3](https://github.com/Herriot65/tradetrack-backend/pull/3). No merge or deployment.

## Outcome and review evidence

The chart system is visibly lighter: thin signed trajectories, fading areas, a compact drawdown strip, narrow trade/distribution columns, slimmer outcome rings and restrained heatmaps. Existing page organization and Nexora tokens remain. The supplied ProTradingData and Nexora screenshots were available and inspected in this checkpoint; the reference informed visual restraint rather than product layout.

**[Before/after gallery and downloadable evidence](review/checkpoint-4/README.md)** contains 52 committed screenshots, numeric comparison, full capture index, bundle measurements, query counts and test results. A reviewer can inspect these directly in GitHub without a running workspace. Representative individual/global Dashboard/Analytics pages, equity/drawdown close-ups, monthly heatmaps, distributions and setup breakdowns cover desktop/mobile and both themes. The complete generated matrix is in workspace `artifacts/checkpoint-4`; reproducible scripts are committed.

Before captures use an unchanged detached `a5d5677` checkout. After source is `95bc1d7`. Each comparison uses the identical deterministic 126-trade mixed dataset spanning November 2025–November 2026, journal configuration, scope, filters and viewport. The review clock is fixed at December 4, 2026. Individual Analytics uses All time to expose both years. These API fixtures isolate visualization; they are **not** the evidence for server aggregation correctness. Real financial acceptance also ran against Django/PostgreSQL without response mocks.

## Audit and implemented changes

The active routes render `OverviewTab`, `AnalyticsTab`, `BreakdownTab` and `GlobalJournalView`. Inactive legacy Hub/Dashboard chart modules were inspected through their consumer graph and were not rewritten merely for consistency. Existing global monthly/yearly/asset/day/hour breakdowns remain tables. Individual monthly performance is the existing multi-year heatmap; no unsupported bar series was invented.

| Area | Before | Implemented |
|---|---|---|
| Individual cumulative curve | 320px detailed plot, uniform positive area | 164px narrow / 224px detailed wide plot; linear signed 1.35px stroke; 11%-to-transparent gradients; separate positive/negative regions |
| Drawdown | 60px plot with 15% solid fill | 40px narrow / 48px wide; 1.1px stroke; 6.5%-to-transparent fill; aligned dates and clear zero baseline |
| Mobile equity/drawdown card | 603px in comparable 390px capture | 393px, about 35% shorter; four date labels and touch/keyboard readout |
| Global cumulative R | 2px line with permanent dots | 1.35px signed linear line, no permanent dots, 2.5px inspection marker, 180px mobile / 224px wide plot |
| Trade sequence / distribution | Columns occupied 70% of slots | Half-slot columns capped at 20px, restrained paint and small radii; precise values preserved |
| Asset/setup/outcome comparisons | Heavier tracks and strips | 4px asset bars, slim setup mean bars and 8px outcome strips |
| Outcome donuts | 11px individual stroke / 16px global ring | 6px individual / 7px global; light-theme central text fixed; global animation disabled for stable inspection |
| Monthly and timing heatmaps | Potentially opaque saturated cells | Existing intensity scale painted with 8–28% tints; missing cells and zero remain neutral |
| KPI cards | Large spacing and text only | More compact hierarchy; win-rate strips use actual classified outcome counts |

A global stylesheet rule was forcing **every Recharts line green at 2px**, overriding component props. It was removed, along with a generic SVG line-color override, so signed colors, thin strokes and zero baselines actually render. The negative scenario was inspected after this correction; tests now check computed line width and gradient use. This is more than a color/opacity change.

Shared paint constants, reusable signed gradients/clips, tooltip surface, outcome strip and responsive global plot sizing live in `src/components/charts/`. Existing AnalyticsCard/EmptyChart/loading/unavailable components and existing date/number/unit formatters remain authoritative. Static touch instructions are translated into French. No library or dependency changes.

## Financial contracts and compatibility

**No backend calculation, API, model, endpoint or migration changed in this checkpoint.** [GLOBAL_API.md](https://github.com/Herriot65/tradetrack-backend/blob/feat/phase-a-foundation/docs/GLOBAL_API.md) remains authoritative. The earlier additive archive migration 0018 remains part of the cumulative PR; Checkpoint 4 adds none.

Existing individual-journal analytics reducers, trade chronology, equity/drawdown values, R/money/percentage conversions and configuration persistence are unchanged. Missing point readouts now use the existing unavailable formatter rather than substituting zero. Global currency totals remain separate; global percentages and financial account equity/drawdown remain unavailable. Normalized R is labelled explicitly. Truncation warnings stay visible.

Exact global maximum normalized drawdown remains the server’s trade-level scalar. The bucketed cumulative series is not used to draw an allegedly exact drawdown curve. No new global drawdown plot or unsupported setup equivalence was added. Scope/type/date/sample filters and origin-aware writes continue to use Checkpoint 3 contracts.

## Validation executed

| Check | Result |
|---|---|
| `npm test` | Pass: configured 9 files containing 41 declared checks; runner reports 9 passing file units |
| `npm run lint` | Pass |
| `npm run build` | Pass; previous >500KB chunk warning eliminated |
| Fixed chart matrix | Pass: 32 views per before/after phase = 4 functional scope/page combinations × 4 widths × 2 themes; no page overflow or runtime errors |
| Supplementary setup/distribution | Pass: 8 captures for each subview per phase across all widths/themes |
| Numeric comparison | Pass: every KPI, trade-status list and table value matches in all 32 paired views; axes intentionally have fewer mobile labels |
| Edge-state browser suite | Pass: positive, negative, mixed, missing, empty and truncated; both themes; null versus zero; separate currency labels; unavailable global %; actual touch tooltip; computed 1.35px signed line; no permanent dots |
| SVG inspection | Pass: actual emulated touch tap and arrow-key selection in both themes |
| Existing analytics-controls suite | Pass: date ranges/limits, calendar exact values, USD/mobile containment and breakdown dropdowns at 320–1440px |
| Phase A navigation suite | Pass: scope/history/refresh/legacy URLs, management/archive/restore, settings separation, header language/theme and mobile drawer |
| Real built frontend → Django → isolated PostgreSQL | Pass, without API response mocks; final production build rerun |
| Targeted PostgreSQL global tests | 9 pass; weighted outcomes, per-journal status, currency/missing/type/source/archive/ownership, bounds and exact-vs-bucket drawdown cases retained |
| Full isolated PostgreSQL suite | 253 pass, same 21 legacy Coach failures; no new failing backend names |
| Legacy theme browser suite | Pre-sign-in preference/reload passes, then login-fixture timeout; reproduced on unchanged `a5d5677` at the same line; not a new chart regression |

Real integration verifies the manually established 53% combined win rate and 6R result, separate USD/EUR amounts, trading/backtesting/sample/date selection, browser history/refresh, journal-origin create/edit/delete with custom fields, real MT5 import, UTC+14 labels, English/French refresh, second-user isolation and mobile overflow. Its authenticated synthetic writes/result are published in the gallery’s results directory. It never uses production data.

Fresh query captures: **6 queries for both 1-row and 30-row trade pages, 6 for Dashboard summary, 11 for Analytics**. These confirm bounded reads and no N+1 growth; they are not a production load benchmark.

The original standalone analytics fixture omitted JSON Content-Type and failed the existing response validator. Its header was corrected; no application validator or test assertion was weakened. A prior source-style test rejected inline gradients; moving definitions into the shared chart module resolved that failure while preserving its assertion. Parallel dev servers initially shared an invalidated Vite cache; review scripts now use isolated caches, and final runs pass.

## Bundle observations

Minified JavaScript totals: **1,898,046 → 1,907,668 bytes** (+9,622, about 0.5%). Summed per-file gzip: **573,390 → 578,422 bytes** (+5,032, about 0.9%). Largest chunk: **623,638 → 414,018 bytes**, about 34% smaller. These are build artifacts, not browser transfer measurements.

Lazy loading `GlobalJournalView` separates global Recharts code from individual journal routing. The former 624KB Journal chunk is split; global view is approximately 380KB, and the largest remaining chunk is the existing rich-notes editor at 414KB. No dependency/configuration overhaul, warning-limit increase or claimed reduction in total bundle bytes.

## Files and durable documentation

Chart edits: `analytics/AnalyticsCard`, `BreakdownCard`, `DonutSection`, `EquitySection`, `KpiRow`, `MonthlyCard`, `SequenceCards`, `TimingCard`; `dashboard/ChartCard`, `EquityCurveChart`; `hub/WinLossDonut`; `journal/BreakdownTab`; `global/GlobalJournalView`; five shared `components/charts/` files. Integration edits: `pages/Journal.jsx` (lazy boundary), `index.css` (conflicting paint overrides), `i18n/fr.js` (touch instructions).

Tests: `chart-review-browser.mjs`, `chart-review-fixtures.mjs`, `chart-scenarios-browser.mjs`, `chart-evidence-compare.mjs`, and the existing `fixture.jsx` header correction. Documentation: this report, both checklists/AGENTS references, authoritative backend chart guide, frontend guide pointer, backend report pointer and committed review gallery/results. [Complete coordinated file inventory](review/checkpoint-4/results/modified-files.txt).

Shared product decisions remain authoritative in the backend repository. This frontend report is the authoritative implementation/review record for Checkpoint 4 and is linked from backend docs; it does not duplicate or replace the financial contract.

## Remaining limitations and Checkpoint 5

Chart refinement is implemented and visually verified in Chromium at 320, 390, 768 and 1440px, light/dark. Physical iOS/Safari and a physical touch device were not tested. Monthly grids and wide detailed tables deliberately retain contained horizontal scrolling on narrow cards. Calendar cells retain their existing appropriate theme tints. Global breakdown tables remain tables, and global exact drawdown remains a scalar; unsupported financial metrics remain explicit.

The 21 legacy Coach failures still mock POST where the provider implementation streams; they remain dedicated stabilization work. The previously reproduced cloud-draft synchronization failure remains visible and was not claimed fixed or rerun here. The older theme suite also has stale authentication/navigation assumptions: its `/auth/me` stub authenticates before the expected login form, and later assertions expect the former Settings dialog. The same login timeout is reproduced on the unchanged baseline; the current chart matrix, navigation suite and real authentication workflow pass. Preserve assertions and repair fixture assumptions during Checkpoint 5.

Ready for Checkpoint 5 regression/stabilization and supervisor review. No Notion integration, strategies, adaptive field types, templates, compliance automation, new financial calculations, production migration, merge or deployment was introduced. Notion remains the next major product phase after Phase A acceptance.
