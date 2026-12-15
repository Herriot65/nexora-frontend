# TradeTrack Analytics — Frontend

A SaaS trading performance dashboard built with React 19 and Vite. Traders can log trades, track multi-year performance, and analyse their edge through an interactive Performance Hub.

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | React 19 + Vite |
| Styling | Tailwind CSS v3 |
| Components | shadcn/ui (Radix UI primitives) |
| Routing | React Router v7 |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| HTTP | Axios |
| Export | html-to-image |

**Path alias:** `@` → `./src`

---

## Getting Started

```bash
npm install
npm run dev        # dev server (localhost:5173)
npm run build      # production build
npm run preview    # preview production build
npm run lint       # ESLint
```

### Environment

Create a `.env.local` file at the project root:

```env
VITE_API_BASE_URL=http://localhost:8000/api   # Django backend
VITE_USE_MOCK=true                             # use mock data (no backend needed)
```

If `VITE_API_BASE_URL` is unset it defaults to `http://localhost:8000/api`.  
Set `VITE_USE_MOCK=true` to run the app entirely with local mock data — no backend required.

---

## Project Structure

```text
src/
├── api/              # Auth, journals, trades, analytics data and coach APIs
├── auth/             # AuthContext, protected/guest routes and session helpers
├── journals/         # JournalProvider, selection and catalog hooks
├── workspaces/       # useWorkspace compatibility alias for useJournal
├── hooks/            # Async queries, trades, journal analytics and preferences
├── components/
│   ├── ui/           # shadcn/ui primitives (Button, Card, Input, Badge, Dialog, …)
│   ├── forms/        # LoginForm, RegisterForm, PasswordInput, FieldError, FormErrorBanner
│   ├── landing/      # Landing page sections (Hero, Features, Pricing, …)
│   ├── dashboard/    # DashboardLayout, WorkspaceSwitcher, WorkspaceFormDialog
│   ├── hub/          # All Performance Hub widgets (see below)
│   └── journal/      # Trading journal components
│
├── pages/
│   ├── Landing.jsx
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── Journals.jsx        # Journal management cards
│   ├── Journal.jsx         # Dashboard, trades, analytics and journal settings
│   └── PersonalSettings.jsx # Personal preferences/security/provider settings
│
├── schemas/          # Zod validation schemas (login, register, workspace)
├── mocks/            # Mock data + mock API functions
└── lib/              # formatters.js, tradeLabels.js, utils.js (cn helper)
```

---

## Authentication

`AuthProvider` wraps the entire app in `main.jsx`. On mount it reads `localStorage` for an access token and calls `GET /api/auth/me/` to rehydrate the user. `tokenService.js` owns all `localStorage` reads/writes for `access` and `refresh` keys.

The Axios instance attaches `Authorization: Bearer <token>` to every request and intercepts 401 responses: it attempts one silent refresh via `POST /api/auth/refresh/`; if that also fails it clears tokens and redirects to `/login`.

`ProtectedRoute` redirects unauthenticated users to `/login`. The `useAuth` hook exposes `{ user, login, logout, loading, isAuthenticated }`.

---

## Journal scope

`JournalProvider` is the authoritative state provider. URL scope is `?journal=all` or a journal ID, with a user-specific browser preference used when the URL has no scope. `activeJournal` is null for All journals. Global Dashboard, Trades and Analytics now use additive owner-scoped reads. Performance separates Trading/Backtesting, excludes synthetic data by default, uses normalized R and groups monetary amounts by currency; unsupported financial percentage/equity metrics are explicit. Workspace modules remain compatibility exports.

Management includes active/archived journals at `/journals`; archival preserves history. Persistent configuration belongs to the backend, and old browser metadata differences require explicit review. See [navigation and scope](docs/NAVIGATION_AND_SCOPE.md) and the authoritative [aggregation proposal](https://github.com/Herriot65/tradetrack-backend/blob/feat/phase-a-foundation/docs/GLOBAL_JOURNAL_SCOPE_CONTRACT.md).

---

## Pages & Routes

| Route | Page | Description |
|---|---|---|
| `/` | Landing | Marketing landing page |
| `/login` | Login | Auth — JWT login |
| `/register` | Register | Auth — account creation |
| `/dashboard?journal=<scope>` | Journal overview | Selected trading performance or normalized global performance |
| `/trades?journal=<scope>` | Trades | Paginated selected/global records and origin-aware entry |
| `/analytics?journal=<scope>` | Analytics | Selected/global detailed performance analysis |
| `/coach?journal=<scope>` | Coach | Requires an individual journal |
| `/journals` | Journals | Existing card management, create/edit/archive/restore/delete |
| `/journals/:id/settings` | Journal settings | Financial configuration, fields, MT5 import and management |
| `/settings` | Personal settings | Profile, preferences, timezone, security and AI provider |

Legacy `/journal/:id?tab=...` URLs redirect with the same journal and subview. `/workspace/:id` and `/workspace/:id/hub` also remain compatible. See docs/NAVIGATION_AND_SCOPE.md for refresh/history behavior.

---

## Trades (`/trades?journal=<id>`)

The workspace page is a pure trading journal — no charts or KPIs.

- Trades fetched via `useTrades()`, grouped by entry date into a timeline
- **Filters:** live search (asset / setup, server-side) + status pills (All / Open / Wins / Losses / Break Even)
- Each trade card shows: side (BUY/SELL), asset, setup, session, R multiple, status — with a coloured left-border accent (emerald = WIN, red = LOSS, amber = OPEN, grey = BE)
- Click any card to **expand** inline: entry/exit datetimes, risk %, trend direction, timeframes, emotion, and notes

---

## Individual-journal analytics (`/analytics?journal=<id>`)

A centralised analytics command centre. All trade data is fetched once and filtered client-side — year selection never triggers a network round-trip.

### KPI Strip (8 cards)

Total R · Win Rate · Total Trades · Avg R · Max Drawdown · Profit Factor · Max Win Streak · Max Loss Streak

Cards have a coloured left-border accent and value text matching metric sentiment (emerald / red / zinc).

### Year View (2-column layout)

**Left column — time-series charts:**
- **Equity Curve** — AreaChart with gradient fill; smart X-axis (year boundaries for multi-year, month boundaries for single-year); mask toggle (eye icon) hides exact R values
- **Drawdown Chart** — Red area chart showing running peak-to-trough drawdown; Y-axis always shows at least −2R range
- **R per Trade** — Bar chart, one bar per closed trade; green = win, red = loss, zero baseline
- **Asset Breakdown** — Horizontal bar chart showing net R per asset, sorted best to worst

**Right column — summary panels:**
- Annual Performance table (filters to selected years)
- Monthly Heatmap (12 × N grid; filters to selected years; click a cell to open month detail)
- Win/Loss donut + Profit/Loss donut

### Year Selection

`HubHeader` provides an **All** button + individual year pills (multi-select toggle). Selecting years narrows the equity curve, drawdown, R-per-trade, asset chart, annual table, and heatmap simultaneously.

### Month Detail Dialog

Clicking a heatmap cell opens a full-screen dialog for that month:
- Equity curve + performance calendar + R-per-trade (left column)
- Stats panel + Win/Loss donut + Profit/Loss donut (right column)
- **Save as PNG** button exports the dialog content at 2× resolution via `html-to-image`

**Performance Calendar** — full month grid; days are coloured by net R (green/red/grey); open-position days show amber with an "OPEN" label.

---

## Data Fetching Pattern

`useAsyncQuery(fetchFn, deps, { enabled })` is the base async hook — handles loading/error state, cancellation, and a `refetch()` callback. Pass `enabled: false` to suppress the fetch.

Journal hooks use the selected journal ID to scope API requests. Existing hooks may use the `useWorkspace()` compatibility alias.

### API Contract (journal-scoped)

```
GET/POST              /api/journals/
GET/PATCH/DELETE      /api/journals/{id}/

GET  /api/journals/{id}/dashboard/summary/
GET  /api/journals/{id}/analytics/equity-curve/?period=weekly|monthly|yearly
GET  /api/journals/{id}/analytics/win-loss-distribution/
GET  /api/journals/{id}/analytics/pnl-by-setup/

GET/POST              /api/journals/{id}/trades/
GET/PATCH/DELETE      /api/journals/{id}/trades/{tradeId}/
```

---

## Mock Data

Set `VITE_USE_MOCK=true` to run without a backend.

Mock dataset: **50 trades** across two years:
- **2025** — 28 closed trades + 2 open positions (Jan–Jun)
- **2024** — 20 closed trades (Jan–Sep)

Mock functions mirror real API signatures so API files delegate with a single `if (USE_MOCK)` guard.

---

## Formatting Utilities

`src/lib/formatters.js` exports:

| Function | Output example |
|---|---|
| `formatR(value)` | `+2.50R` / `-1.00R` |
| `formatPercent(value)` | `60.71%` |
| `formatNumber(value)` | `1,234` |
| `formatDate(iso)` | `Jun 12, 2025` |
| `formatDateTime(iso)` | `Jun 12, 2025 13:30` |
| `formatTradePeriod(iso)` | Period label |

Google authentication: set `VITE_GOOGLE_CLIENT_ID` to your Google OAuth web client
ID, matching backend `GOOGLE_CLIENT_ID`. Register the frontend origin in Google
Cloud's authorized JavaScript origins. Rebuild after changing Vite environment
variables. See the backend readme for setup and migration instructions.


## AI Coach

Open **AI Coach** in the sidebar (`/coach`) for conversation, output controls,
and arbitrary scheduled coaching tasks scoped to the selected journal.
The feature uses the Django backend; it does not simulate AI responses.
See [backend setup](https://github.com/Herriot65/tradetrack-backend/blob/main/docs/ai-coach.md) for the server API
key, migration, scheduler, data access, and usage limits.

Run `npm run test:coach` for the mocked browser flow. Set `PLAYWRIGHT_MODULE`
if Playwright is installed outside this project. No paid AI calls are made
by this test.


## Production API region

The Theme menu offers **Classic** and **3D** designs independently of
**Light**, **Dark**, or **System** color mode. It is available on the landing
page (including mobile), login/signup pages, the workspace header, and account
settings. 3D is the default; an explicit Classic choice is retained. The design is saved in this browser and
updates other open tabs without changing account data or clearing forms.
3D uses the scenes and visual styles from `experiment/nezora-3d-motion`, scoped
to that design; reduced-motion preferences and the landing scene's pause control
are respected. Run `npm run test:design` for the browser regression checks.

Vercel builds pin `VITE_API_BASE_URL` to `/api` in the
`buildCommand` in `vercel.json`, and proxy `/api/*` to the Frankfurt backend.
This command takes precedence over an older
API URL stored in Vercel's project environment. Other project variables, such as
the Google client ID, retain their existing values. Local development still uses
`.env` and the normal `npm run dev` / `npm run build` commands.

The Frankfurt service uses the existing Supabase database and signing key, so
this cutover does not require database migration or moving browser storage.
For rollback, revert the `vercel.json` build-command change and redeploy the
frontend. The Ohio service remains available during verification. It is also the
source of the initial server-side Blueprint secret references; decouple those
references before deleting the Ohio service.

The ordered API route preserves Django's trailing slashes and runs before
static files and the SPA fallback, so API responses never fall through to HTML.
Deploy from this repository's root, where `vercel.json` lives, using the Vite
framework and `dist` output directory. Do not deploy `dist` as a standalone static
directory: that omits the API proxy and can serve `index.html` for API requests.
With the Vercel CLI authenticated and linked to the existing project, run
`vercel deploy --prod` from this directory. Each deployment has a new immutable
URL; use the returned URL or the project's production alias when verifying.

After deployment, an anonymous `GET /api/auth/me/` must return `401` with JSON,
and `GET /api/auth/csrf/` must return JSON containing `csrfToken`. Neither may
return HTML. Check `/register` and `/login` in a fresh browser session, create a
test account, then sign in. Registration creates the account and opens login;
signing in establishes the browser session. Run `npm run test:auth-routing` for
the static-fallback regression and `npm run test:session` for signup and login
against a temporary local database.
