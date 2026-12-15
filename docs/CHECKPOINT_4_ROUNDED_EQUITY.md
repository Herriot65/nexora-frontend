Complete handoff: [consolidated Checkpoint 4 report](CHECKPOINT_4_REPORT.md). This document is the detailed equity implementation appendix.

# Equity rendering from the supplied component

The user's SVG snippet is now the basis for the equity connector and gradient. Original page layouts remain: Trade status beside Dashboard equity; Win/loss and Profit/loss beside individual Analytics equity/drawdown; global performance full width. No monthly bar chart is added.

## Current follow-up — softer flow and green

The latest reference requests less prominent waves and a softer green. Up to 60 finite plotted observations now use **monotone X interpolation**, which preserves all observations and segment bounds while allowing a continuous slope through intermediate points. This supersedes the earlier midpoint-cubic connector's forced horizontal tangent at every observation. Above 60 observations the requested linear segments remain. Neither series is averaged, resampled, simplified or altered; genuine trade-to-trade extrema remain visible.

The outline remains 1.5 CSS pixels, now at 48% opacity with muted green/loss colors. The dark green area fades from `#28563a` to `#121b16`; the light theme uses a pale desaturated green. This lowers contrast at small zigzags rather than hiding real outcomes. The same connector and palette apply to individual SVG and global Recharts views. Single/empty data, negative regions, R subtitles, exact observation date positions, global exact drawdown, touch inspection, original neighbors and dense-series threshold remain intact. No blur or moving average is used.

Latest executed validation includes the real built frontend → Django → isolated PostgreSQL workflow, without API mocks; all checks pass. The full backend suite was not rerun for this rendering follow-up.

Current screenshots and executed results: [softer equity review](review/equity-soft/README.md). Earlier sections below record the prior supplied-component implementation; this section supersedes their connector, palette and full-opacity outline guidance. Product visual acceptance remains open.

## Earlier supplied-component implementation

- The exact midpoint cubic construction: `C(midX, y0, midX, y1, x1, y1)`, with horizontal tangents at each observed point. Individual SVG charts use a shared geometry helper; global Recharts charts use the equivalent built-in `bumpX` curve up to 60 finite plotted observations. Above 60, both renderers use linear segments without dropping any observations. The individual pre-trade zero baseline counts as a plotted point.
- Fixed-frame `gradientUnits="userSpaceOnUse"` shading, rather than stretching a transparent gradient over the path's bounding box. Dark mode uses the supplied `#2d6a45` → `#121d17` palette. The gradient starts at the same proportional height as y=139 within the snippet's 57..389 plot frame. Light mode has its own theme-aware palette.
- A visible 1.5 CSS pixel outline above the filled area, with a clear zero baseline. Existing tooltip and touch/keyboard inspection are retained.

## Safe adaptations

Auto-scaling and unit-aware labels remain instead of forcing the sample's `max=40`, fixed pixel dimensions or title on every journal. Responsive plot sizing preserves readable mobile labels. The fill closes at zero and negative regions use loss colors, avoiding green negative performance. Missing observations split paths rather than becoming zero. Existing drawdown uses its original linear path; it is not recalculated or rounded.

This changes displayed connectors between observations, not recorded observations or financial calculations. Each cubic segment stays inside the rectangle defined by its endpoints: its vertical derivative is `6t(1-t)(y1-y0)` and cannot reverse sign between them. Hence it introduces no overshoot or new peaks/troughs. Every endpoint is preserved. Tooltip values remain recorded values; no financial metric is calculated from interpolated positions.

Global normalized R remains distinct from financial account equity. Existing exact trade-level drawdown scalar, bucketed series, unavailable global percentage returns, separated currencies, scope/date/type/sample filters and truncation labels retain their contracts.

## Review and validation

[Current rendered screenshots and results](review/equity-detail/README.md)

Seven geometry checks cover the supplied cubic commands, equality with Recharts `bumpX`, dense monotonic/bounded sampling of rising/falling/flat/sign-crossing segments, gaps versus real zero, and the reference gradient frame. The configured frontend suite now includes ten test files. Current browser results, numerical comparison, lint/build and real Django/PostgreSQL acceptance are linked in the review directory.

No backend runtime, model, migration, API or financial-definition changes. Existing Coach/cloud-draft/theme-fixture debt remains documented; the full backend suite is not rerun for this paint/interpolation change. The supplied code supersedes the earlier linear-only rendering guidance; product visual acceptance remains open. Existing Phase A branches/draft PRs remain unmerged and undeployed.

Executed results: ten frontend test files pass, including all seven geometry checks; lint and production build pass. The 32 scope/page/theme/viewport browser views pass, and all KPI/status/table values match the previous delivery. Positive/negative/mixed/missing/empty/truncated scenarios and the final built frontend → Django → isolated PostgreSQL workflow pass. The original supplied-component implementation was `5331424`; the follow-up refinement is recorded in the current review gallery.

## Follow-up: outline, R summary and exact date positions

Implemented and verified: 1.5px visible outline, linear segments above 60 plotted observations, and a shared subtitle displaying total R and maximum drawdown in R. Global subtitles use the backend exact trade-level R scalars, never drawdown inferred from bucketed chart data. Individual subtitles reuse the existing R analytics reducer, including when the visible curve uses money or percentages. Missing values remain unavailable rather than zero; a genuine zero return remains a valid zero.

Date ticks are selected from unique actual observation indices and placed at those points' exact x coordinates. Observation-index spacing is retained; this does not introduce a continuous calendar scale. The individual zero baseline is labelled Start (Départ in French); remaining labels show actual dates. End-label anchors avoid clipping. A single global observation displays one correctly positioned marker/date rather than an invented second record. A single individual trade retains its existing zero baseline plus trade observation. Empty data uses the existing empty state.

Validation: ten configured frontend test files pass (including seven geometry checks); lint/build pass. All 32 scope/page/theme/width views pass, with unchanged KPI/status/table values against the previous delivery. The new browser edge suite covers 28 individual/global/theme cases for negative, empty, single, zero and 59/60/61 records, plus 320/768/1440px sweeps. It verifies path endpoints, exact date tick alignment, adaptive interpolation, line weight, subtitle R integrity under monetary display and no page overflow. The real built frontend → Django → isolated PostgreSQL acceptance passes without API mocks. Review screenshots were visually inspected. No backend runtime/API/database changes or dependencies were introduced; the full backend suite was not rerun for this follow-up. Existing Coach, cloud-draft and legacy theme-fixture debt remains for Checkpoint 5. Physical Safari/iOS remains untested; product visual acceptance remains open.

Current implementation commit: `7e56e12`. Additional missing/truncated/currency/touch browser scenarios pass. Largest production JavaScript chunk remains approximately 414KB.
