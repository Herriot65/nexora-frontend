# Checkpoint 4 — reference alignment after feedback

**Superseded visual treatment:** the monthly bar feature was a misinterpretation and has been removed. [Current equity-only correction and screenshots](CHECKPOINT_4_EQUITY_CORRECTION.md). The records below are historical, not instructions to reintroduce it.
The first delivery reduced visual weight but did not achieve the requested reference treatment. In particular, monthly performance remained a heatmap/table, and the fading equity area was too faint or absent globally. This revision addresses those differences. **Product visual acceptance remains open.**

[Focused before/after comparison and current screenshots](review/checkpoint-4-reference/README.md)

## What changed

- Visible gradient equity areas fade from 28% to 1.5% near zero. Both positive and negative regions retain the thin 1.35px linear trajectory. The individual plot fits actual data extents with 4% presentation padding, so a small early loss does not force a large empty negative region.
- Actual monthly gain/loss bars sit beside equity on wide screens and stack on mobile. Their restrained vertical gradients, narrow columns and clear zero line follow the reference’s chart treatment while keeping Nexora’s cards and identity.
- Bars display existing monthly totals directly. No new calculations, synthetic production trends, smoothing or artificial extrema. The numerical curve shape depends on the selected trades; it is not traced from the reference picture.
- Existing global detail tables, the individual multi-year heatmap, outcome distributions, compact drawdown, status counts and recent activity remain available. Navigation and settings are unchanged.

## Financial meaning

Individual month bars retain existing **entry-month** semantics and the selected R/money/percentage unit. Monetary labels show the journal’s actual currency code. Global bars show **realized R by closing month**. Global Dashboard uses the API’s monthly bucket `total_r`/`eligible_count`; daily/yearly selection explicitly explains that monthly bars require the monthly period. Global Analytics uses the existing bounded `monthly` group independently of the cumulative-series period. No months are reconstructed from truncated buckets.

Missing values are not plotted as zero; real zero stays available for inspection. Multi-year datasets expose a year selector. Truncation warnings remain. Global percentages and aggregate financial equity/drawdown remain unavailable. Global cumulative performance is still explicitly normalized R, and no exact drawdown curve is inferred from bucketed data. Backend APIs, models and financial services are unchanged.

## Review evidence

The new fixed review fixture contains 96 synthetic source trades across 2026, including positive and negative months. Monthly R totals are independently specified as `[2.4, 5.6, -3.2, 7.2, 9.6, -1.6, 4, 7.2, 6.4, -0.8, -4, 3.2]`, totaling 36R. Both the previous delivery (`dde43fc`) and revision use the exact same source trades, scopes, filters, units, theme and viewport. A separate real Django/PostgreSQL suite validates integration; fixture screenshots do not replace it.

Validation results and reproducible scripts are published in the linked comparison. Legacy Coach/cloud-draft/theme-fixture debt remains documented in the original report. No merge or deployment.

## Executed validation and cost

- 32 before/after scope/page/theme/width views at 320, 390, 768 and 1440px; all KPI/status/table values remain identical.
- After views verify the exact twelve R bars, their sign/zero-line geometry, monetary values, touch readouts and French refresh labels.
- Frontend suite: 9 configured files pass. Full lint and production build pass. Existing analytics controls/date/calendar checks and positive/negative/missing/empty/truncated chart scenarios pass.
- Final built frontend → real Django → disposable PostgreSQL acceptance passes without API response mocks, including 53% weighted win rate/6R, grouped currencies, filters/history, origin-aware CRUD/custom fields/MT5 import, timezone and user isolation. No backend code or migration changed. The earlier 253-pass/21-Coach-failure full backend result is retained as history; that full suite was not rerun for this presentation-only revision.
- Total minified JS is 1,925,438 bytes, versus 1,907,668 in the first delivery (+17,770, about 0.9%); summed gzip 582,794 versus 578,422 (+4,372, about 0.8%). Largest chunk remains 414,018 bytes and the build has no size warning. No dependencies were added.

Source implementation: `72d59d4`, on the existing `feat/phase-a-foundation` branch and draft frontend PR #6. Backend PR #3 receives coordinated guide/checklist updates only. No merge or deployment.
