# Checkpoint 2: navigation, management and settings

The sidebar contains Dashboard, Trades, Analytics and AI Coach. Journals and personal settings are reached from the selector and profile menu, without extra sidebar destinations. Header language/theme controls and saved preferences remain available, including mobile.

Current routes: /dashboard (performance overview), /trades (records/entry), /analytics (detailed analysis), /coach, /journals (existing card management), /journals/:id/settings, /settings (personal preferences/security/provider configuration). Journal.jsx reuses existing financial components; no chart calculations or styling were redesigned.

JournalProvider owns URL scope. ?journal=all sets activeJournal to null; a numeric ID resolves only that journal. The URL wins over the user-keyed local preference. Unknown IDs show unavailable rather than another journal. The selector stays on the functional page; journal settings changes its explicit ID when selecting another journal and returns to management for All. Browser back/forward and refresh use the URL directly. Query helpers centralize links and legacy redirects.

Checkpoint 3 implements All-journal Dashboard, Trades and Analytics with server-side aggregation/pagination. Trading/Backtesting, dates, search/status and explicit sample inclusion are visible, URL-backed filters. Global financial percentage returns, combined account equity/drawdown and setup comparison remain unavailable with reasons. Coach still requires an individual journal. No hidden single-journal requests are made under All. Creating/importing first requires a destination chooser; edits/deletion use each row’s originating journal and existing form/catalog/field/draft implementations. Creation from the selector opens the newly created journal.

Management keeps the existing card identity and supports create/open, rename via the shared configuration dialog, settings, archive/restore and confirmed deletion. Active and archived tabs remain accessible. Active journal counts omit archived records; explicitly opened archived journals carry a warning and retain historical access. Existing metadata reconciliation and recovery copies remain intact. Missing capital is omitted on creation; the backend retains its established defaults.

Personal settings show profile information and existing preferences, language/appearance, timezone, security/session controls and AI provider/model configuration. Journal settings contains general/financial fields, the existing fields view and MT5 import. Fields can still be customized inside trade entry. No empty future-feature interfaces were added.

Compatibility: /journal/:id?tab=overview|trades|analytics|breakdown|settings|custom-fields redirects to its matching destination with the same ID. Breakdown and custom-fields subviews use ?view=. Older /workspace/:id and /workspace/:id/hub also redirect. Existing scoped API endpoints remain unchanged.

Backend migration 0018 adds is_archived (default false, indexed), exposed as a writable boolean through existing journal CRUD. Apply the additive backend migration before enabling archive actions. Old clients may ignore this response property. There is no archive endpoint or destructive data migration. Reversing the migration removes archive flags, so prefer code rollback retaining the additive schema; history/configuration are unaffected.

The approved design remains in backend docs/GLOBAL_JOURNAL_SCOPE_CONTRACT.md. Implemented global reads reuse per-journal classification/drawdown services, enforce ownership/source/type eligibility and keep currency groups separate; see GLOBAL_API.md for current definitions.

The authoritative implemented global contract is backend docs/GLOBAL_API.md; checkpoint evidence and limitations are in CHECKPOINT_3_REPORT.md. Global presentation units live in the URL. Global queries include user/scope/type/date/search/status/timezone/source/catalog identity and are invalidated after writes. Journal names remain literal user content; only standardized labels are translated. Global calendar bucket labels retain the requested timezone date rather than converting bucket midnight to browser time.

## Combined Analytics for All journals (2026-12-21)

On request, /analytics?journal=all now shows the same Analytics board as a single journal instead of the reduced global page. The client loads every closed trade from the user's active journals of the selected type through GET /api/trades/?journal=all (compact paging, synthetic records excluded) and runs the existing analytics reducers in R. Each record keeps its originating journal's break-even status through effective_status. Money is offered only when every included journal uses one currency; otherwise per-currency totals are listed. Percentages are not offered, because each journal has its own capital. Trading and backtesting stay separate. Dashboard and Trades keep the server-aggregated global views. The global-journal, chart-scenarios and equity-reference browser suites were updated for this page; they need Playwright (and, for global-journal, Django with PostgreSQL) and have not been run in the cloud sandbox.

## Combined Dashboard for All journals (2026-12-22)

/dashboard?journal=all now shows the same overview as a single journal (key numbers, equity curve, trade status, recent trades), fed by the same GET /api/trades/?journal=all load as combined Analytics and computed in R. A "By journal" table adds each journal's trades, win rate, expectancy, net R and money in that journal's own currency; currencies are never added together. Money is offered as a display unit only when every included journal shares one currency, and percentages are not offered. Trading and backtesting stay separate through the page's journal type control. The All journals Trades page keeps the server-paginated global view. The equity-reference browser suite was updated; the global-journal, chart-scenarios, chart-review, equity-edge and phase-a-navigation suites were moved to this dashboard on 2026-12-23 and, with the rest of the browser suites, pass in the cloud sandbox (global-journal and real-drafts against Django with a disposable PostgreSQL).

Each journal's Trades search, status and sorting, and the Analytics date range, display unit and break-even choice, are kept in memory while moving between pages and reset on reload.

An account without any journals sees the welcome screen on Dashboard, Trades, Analytics and Manage journals. Archived journals count as journals, and a failed load keeps the normal page.
