# Checkpoint 4 — equity-only correction

**Rendering update:** the user subsequently supplied a rounded equity component. [Current implementation and screenshots](CHECKPOINT_4_ROUNDED_EQUITY.md) supersede the linear connector and transparent-gradient details below; the original panels remain restored.

The reference was intended to guide equity rendering. Adding a monthly-performance bar chart and replacing neighboring panels was a misinterpretation. That feature is removed. **Visual acceptance remains open.**

[Current equity and restored layouts](review/equity-only/README.md)

## Scope restored

- Dashboard: Trade status is back beside equity in its original layout.
- Individual Analytics: Win/loss and Profit/loss are back beside equity/drawdown.
- Global Dashboard/Analytics: the original full-width curve and existing detail tables are restored.
- The added monthly bar component, wiring and translations are removed. The earlier existing monthly tables/multi-year heatmap are preserved.

## Equity representation

The bright mint outline over a faint tint is replaced with an emerald shaded area and a subdued 1px boundary at 40% opacity. Dark-mode opacity fades through 70%, 34% and 3.5%; light mode uses 28%, 14% and 3.5%. The zero baseline and muted axes remain; dotted grids inside equity are removed. Drawdown's existing styling and diagnostic grid remain unchanged.

This is paint only: all original trade/bucket coordinates remain linear. No smoothing, fabricated path or altered performance values. Global normalized R stays explicitly distinct from account equity and exact trade-level drawdown. Units, missing values, currency separation, eligibility, truncation, filters, scope, configuration and existing financial calculations are preserved. No backend API/model/migration changes.

## Validation

- 32 actual-app scope/page/theme/width views at 320, 390, 768 and 1440px pass. Tests explicitly verify absence of the added monthly chart, placement of the original neighboring panels, computed boundary/fade styling, touch/keyboard inspection and no overflow/runtime errors.
- Every KPI, status count and existing table value matches the previous delivery under identical fixed source trades, scopes and filters.
- Frontend configured unit suite, lint and production build pass. Positive/negative/mixed/missing/empty/truncated chart scenarios pass. Current integration and control results are included in the review directory.
- Real built frontend → Django → disposable PostgreSQL acceptance reruns without API response mocks. The earlier full backend Coach failures and cloud-draft/theme-fixture debt remain recorded; no fix or full backend-suite rerun is claimed here.

The earlier monthly-bar revision report/gallery are retained only as history and marked superseded. Current implementation instructions are in the authoritative backend chart guide. Both existing Phase A branches and draft PRs are retained; no merge or deployment.
