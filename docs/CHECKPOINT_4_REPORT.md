# Phase A — Checkpoint 4 consolidated delivery report

Date: 5 December 2026. **Implementation and recorded technical validation are complete for the current visualization scope; ready to begin Checkpoint 5 regression and stabilization.** Product visual acceptance remains open. Phase A as a whole is not complete. This consolidation adds documentation, not another implementation or test run.

This is the authoritative Checkpoint 4 handoff. It supersedes earlier rendering descriptions. [Detailed equity implementation](CHECKPOINT_4_ROUNDED_EQUITY.md) is an appendix; [the initial delivery report](CHECKPOINT_4_INITIAL_REPORT.md) and earlier galleries are retained as historical evidence. Shared product decisions and financial definitions remain authoritative in the backend repository.

## 1. Repository and delivery state

Both repositories use the existing `feat/phase-a-foundation` branch, targeting `main` through existing draft [frontend PR #6](https://github.com/Herriot65/tradetrack-frontend/pull/6) and [backend PR #3](https://github.com/Herriot65/tradetrack-backend/pull/3). No duplicate branch/PR, merge, production deployment or destructive production migration was created.

Latest implementation/evidence references before this report consolidation:

| Repository | Commit | Purpose |
|---|---|---|
| Frontend | `c8ec2ae` | Soft monotone flow, muted equity palette/outline and regression checks |
| Frontend | `aaba602` | Latest visual evidence and validation results |
| Frontend | `7e56e12` | 1.5px outline, adaptive density, R subtitle and actual-point date alignment |
| Frontend | `0d07122` | Corresponding edge-case screenshots/results |
| Backend | `9d60c92` | Current shared visualization guidance; documentation only |

The subsequent documentation-only report commit is visible in PR history. Source and evidence above remain identifiable independently of that commit.

## 2. Implemented behavior

### Equity and cumulative performance

- A 1.5 CSS pixel line sits above the filled equity area, now at 48% opacity with muted equity-specific green/loss colors. Dark green fades from `#28563a` to `#121b16`; light mode uses a pale desaturated green. Other product profit/loss tokens retain their identity.
- Up to 60 finite plotted observations use shape-preserving monotone X. It flows through each observation without forcing horizontal tangents at every point, reducing the repeated artificial ripples of the prior midpoint-cubic connector. Segment bounds and endpoints are preserved; no overshoot/new extrema are introduced.
- Above 60 observations both renderers retain the requested linear segments. The existing individual pre-trade zero baseline counts as a plotted observation. True trade-to-trade fluctuations remain visible; no moving average, blur, resampling or removal of observations hides them.
- Individual SVG and global Recharts use equivalent sparse geometry. The user-space gradient stays anchored to the plot frame, closes at zero and uses loss colors below zero. Null gaps remain gaps.
- Subtitles show **Total R** and **Max drawdown in R**, including when the individual chart is displayed in money or percentages. Individual R values reuse the existing R analytics reducer. Global values use exact backend trade-level scalars, never drawdown reconstructed from period buckets.
- Date labels are selected from unique actual observation indices and positioned at those exact x coordinates. Existing observation-index spacing is retained, rather than introducing a continuous calendar scale. The individual baseline is labelled Start / Départ.
- A single individual trade retains its existing zero baseline plus trade. A single global observation has one marker and one date, without an invented second record. Empty data uses the existing empty/unavailable state; genuine zero remains valid.
- Tooltips show recorded values; touch and keyboard inspection remain available. There are no permanent markers on multi-point series.

### Drawdown and existing chart system

Drawdown stays linear, with a 1.1px stroke, 6.5%-to-transparent fill and 40px narrow / 48px wide plotting height. It remains visually secondary, with an aligned timeline and clear zero baseline. It is not recalculated from the displayed equity connector.

Existing trade-sequence and distribution bars use narrower columns, restrained paint and small radii. Asset/setup bars and outcome strips are slimmer; individual/global outcome rings are 6px/7px. Heatmaps preserve their existing intensity scale with subdued tints, keeping missing/zero neutral. KPI cards use more compact hierarchy and outcome indicators based on real classified counts. No decorative or fabricated trends were added.

Shared chart constants, signed gradients, tooltip surfaces, date/value formatting, loading/empty/unavailable states and responsive containers reuse the existing design system. Recharts is retained. Conflicting global CSS that forced Recharts lines green at 2px was removed. No new charting dependency was introduced.

### Layout and preserved workflows

Dashboard retains Trade status beside equity. Individual Analytics retains Win/loss and Profit/loss beside equity/drawdown. Global performance remains full width with its existing detail tables. **The mistakenly introduced monthly bar chart is removed and must not be reintroduced.** Existing monthly tables, multi-year heatmap and supported analytical breakdowns remain.

Prior navigation, global scope, journal management/archive/restore, personal/journal settings separation, configuration persistence/reconciliation, legacy routes, language/theme controls and explicit trade/import destination selection remain intact. Checkpoint 4 does not redesign those workflows or introduce multi-journal Coach behavior.

## 3. Financial integrity, APIs and database

**Checkpoint 4 introduces no backend runtime, calculation, endpoint, API contract, model or migration change.** The cumulative PR still contains the earlier archive migration 0018; it is not a new chart migration. No stored journal IDs, recovery metadata, trades or financial configuration were intentionally modified by chart work.

[Backend GLOBAL_API.md](https://github.com/Herriot65/tradetrack-backend/blob/feat/phase-a-foundation/docs/GLOBAL_API.md) remains authoritative:

| Contract | Preserved behavior |
|---|---|
| Missing values | Distinct from zero; unavailable values are not fabricated |
| Outcomes and R metrics | Existing originating-journal classification, manual overrides and eligibility reducers |
| Monetary performance | Currencies remain separate; no invented conversion |
| Global percentage returns | Remain unavailable |
| Individual money/percentage/R | Existing calculation semantics preserved |
| Global cumulative curve | Explicitly labelled normalized R, not actual account equity |
| Global drawdown | Exact trade-level normalized R scalar; no supposedly exact curve inferred from buckets |
| Scope and filtering | Journal/type/date/timezone/sample filters remain functional; default synthetic/archive exclusions preserved |
| Series limits | Existing truncation indicators remain visible |
| Breakdowns | Unsupported setup/asset equivalence or financial aggregates are not invented |

Existing journal-scoped writes remain origin-aware; no global write API was added. Frontend chart interpolation never supplies financial metric inputs.

## 4. Validation and evidence

Latest executed checks below relate to `c8ec2ae` and its evidence commit. They are not newly rerun by this documentation consolidation.

| Latest check | Result and published evidence |
|---|---|
| Frontend unit suite | Pass: 10 configured test files, including 8 geometry checks. [Log](review/equity-soft/results/unit.txt) |
| Lint | Pass. [Log](review/equity-soft/results/lint.txt) |
| Production build | Pass. [Log](review/equity-soft/results/build.txt) |
| Routed chart matrix | Pass: individual/global Dashboard/Analytics × dark/light × 320/390/768/1440px = 32 views. [Log](review/equity-soft/results/browser.txt) |
| Numerical comparison | Identical KPI/status/table values in all 32 views versus the preceding equity delivery. [Result](review/equity-soft/results/value-comparison.json) |
| Edge cases | Pass: 28 negative/empty/single/zero/density combinations plus width sweeps. Checks line weight/opacity, 60/61 switch, actual endpoints/date alignment, R subtitle under monetary display, single marker and overflow. [Log](review/equity-soft/results/edges.txt), [cases](review/equity-soft/results/edge-cases.json) |
| Missing/mixed/truncated/touch | Pass, including currency separation and unavailable global percentages. [Log](review/equity-soft/results/scenarios.txt) |
| Real frontend → Django → PostgreSQL | Pass against disposable isolated PostgreSQL, without API response mocks or production data. [Log](review/equity-soft/results/real.txt) |
| Rendered visual inspection | Performed in Chromium at the four widths, both themes; screenshots inspected, not merely generated |

Geometry checks verify endpoint fidelity, Recharts equivalence, bounded monotonic interpolation, constant-slope continuity, missing gaps, real zero, density switching and tick uniqueness. Real integration verifies the manually established 53% weighted outcome / 6R example, separate currencies, type/sample/date scope, history/refresh, origin-aware create/edit/delete with custom fields, real MT5 import, timezone/locale, second-user isolation and mobile workflows.

Earlier in Checkpoint 4, existing analytics controls and navigation/settings/management/header/mobile browser suites passed. The full isolated PostgreSQL suite recorded **253 passes and 21 legacy Coach failures**, and nine targeted global tests passed. These are historical checkpoint results, **not full-suite reruns after the latest paint/connector follow-up**. No new failing backend names were identified in that earlier comparison. Assertions were not weakened to conceal debt.

Earlier measured query counts were 6 for both 1-row and 30-row trade pages, 6 for Dashboard summary and 11 for Analytics, demonstrating no observed N+1 growth in those fixtures. They are historical functional query measurements, not a fresh production load benchmark.

## 5. Screenshot review

**[Current before/after gallery](review/equity-soft/README.md)** is the primary review evidence, accessible in GitHub without the Cloud preview. It links comparable prior/current screenshots using identical source records, scope and filters. Current equity fixtures contain 96 synthetic trades; initial broad chart-system comparisons used a separate fixed 126-trade fixture. Do not compare those different datasets as though they were the same baseline.

Representative current images:

| View | Evidence |
|---|---|
| Individual desktop, dark | [Equity](review/equity-soft/individual-dashboard-dark-1440-equity.png) |
| Individual desktop, light | [Equity](review/equity-soft/individual-dashboard-light-1440-equity.png) |
| Individual mobile, dark/light | [Dark](review/equity-soft/individual-dashboard-dark-390-equity.png), [light](review/equity-soft/individual-dashboard-light-390-equity.png) |
| Smallest tested width | [320px](review/equity-soft/individual-dashboard-dark-320-equity.png) |
| Global Analytics desktop | [Dark](review/equity-soft/global-analytics-dark-1440-equity.png), [light](review/equity-soft/global-analytics-light-1440-equity.png) |
| Global Analytics mobile | [390px](review/equity-soft/global-analytics-dark-390-equity.png) |
| Original neighboring panels | [Dashboard](review/equity-soft/dashboard-dark-1440-layout.png), [Analytics](review/equity-soft/analytics-dark-1440-layout.png) |
| Edge cases | [Negative](review/equity-soft/negative-1-dark-390.png), [single trade](review/equity-soft/single-1-dark-390.png), [empty](review/equity-soft/empty-all-light-390.png) |

[Initial chart-system gallery](review/checkpoint-4/README.md) retains before/after drawdown, monthly heatmap, setup/distribution and supplementary mobile evidence. Later galleries supersede its equity styling. Neither tests nor agent visual inspection constitutes product-owner approval.

## 6. Bundle and architecture observations

A lazy boundary around GlobalJournalView removed the initial oversized Journal chunk without replacing Recharts or relocating the application. Initial measured largest JavaScript chunk decreased from **623,638 to 414,018 bytes**, approximately 34%. Initial total JS grew about 0.5%, summed gzip about 0.9%; this was a chunk-splitting improvement, not a total-byte reduction.

The latest build still reports the largest chunk at **414.01KB**, with GlobalJournalView at **385.68KB**. Earlier exact total/gzip measurements are historical, not recalculated totals for the latest small connector addition. No dependencies, infrastructure deployment or warning-limit relaxation was introduced. The individual connector helper avoids importing the global chart bundle merely to produce its SVG path.

## 7. Modified files and documentation

[Full application/test/config file inventory relative to pre-Checkpoint-4 `a5d5677`](review/equity-soft/results/checkpoint-files.txt).

Main frontend areas: analytics cards/equity/distributions/heatmaps; shared `components/charts/` theme, gradients, tooltip, subtitle and geometry; Dashboard chart/card; global view; outcome donut; journal breakdown; `useJournalAnalytics.js`; French translations; conflicting global CSS; Journal lazy boundary. `package.json` registers geometry tests; it adds no dependency. Browser fixture headers were corrected without weakening application validation.

Backend changes are documentation only: AGENTS.md and `docs/CHART_DESIGN_GUIDELINES.md`, `CHECKPOINT_4_REPORT.md`, `PHASE_A_CHECKLIST.md`. The shared chart guide is authoritative for design standards; GLOBAL_API.md remains authoritative for finance. Both AGENTS/checklists reference the current report. Historical reports and screenshots remain preserved rather than silently rewritten as current success claims.

## 8. Known limitations and carried debt

| Item | Status and impact |
|---|---|
| 21 legacy Coach tests | Unresolved; prior investigation found POST mocks versus streaming implementation mismatch. Coach regression coverage needs repair/revalidation; functionality is not declared universally verified |
| Cloud-draft synchronization | Prior multi-device browser failure reproduced on unchanged baseline; not fixed. Single-device/origin-aware draft cleanup is not proof of cloud sync |
| Legacy theme browser fixture | Baseline-reproduced login/navigation assumptions, including preauthenticated stub and former Settings dialog. Current theme matrix passes; legacy suite remains unresolved |
| Cloud HTTP preview | User repeatedly observed portal 503 despite local app HTTP 200 and configured port 3000. Hosted access remains unverified/unresolved; screenshots in GitHub are durable evidence, not an interactive-preview fix |
| Safari/iOS/physical touch | Not tested; Chromium emulated touch is not physical-device acceptance |
| Product visual acceptance | Open; latest requested softening is implemented and inspected, but no owner approval is inferred |
| Dense real fluctuations | Remain visible by design; the >60 linear rule and accurate observations prevent hiding them for cosmetic smoothness |
| Wide tables/heatmaps | Contained horizontal scrolling remains intentional; page-level overflow is checked |

## 9. Readiness for Checkpoint 5

**Ready to begin regression/stabilization, not ready to claim Phase A finished or production-approved.** Proposed next work:

1. Reproduce and repair the legacy Coach test/streaming contract mismatch; validate conversations, cancellation, scheduled tasks and provider configuration without weakening assertions.
2. Diagnose/fix cloud-draft multi-device synchronization, offline recovery and conflicts; preserve recovery metadata and notes/screenshots.
3. Repair stale theme/authentication/navigation browser fixtures and rerun supported settings/mobile workflows.
4. Run the final frontend tests/lint/build and full isolated PostgreSQL/backend suite; compare failing names against the historical baseline and close or explicitly document residual issues.
5. Revalidate financial eligibility, scope/cache isolation, ownership, archive/restore, imports, custom fields, notes/screenshots and legacy routing across the coordinated frontend/backend branches.
6. Resolve or independently verify interactive preview delivery; obtain final product visual review and representative Safari/iOS coverage where available.
7. Update the final Phase A checklist/report and present explicit merge/deployment readiness separately from implementation completion.

Continue the existing branches/draft PRs. Do not merge or deploy without explicit approval. Notion remains the next major product phase **after** Phase A stabilization/acceptance; no Notion, strategies, adaptive fields, templates or compliance automation is included here.
