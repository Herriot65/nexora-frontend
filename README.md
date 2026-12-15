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
│   ├── analytics/    # Active journal charts and analytics
│   ├── dashboard/    # Journal creation and selection
│   ├── journal/      # Trades, forms, imports, screenshots and custom fields
│   ├── coach/        # AI coach controls
│   ├── landing/      # Marketing sections
│   └── ui/           # Shared controls
├── pages/            # Landing, Login, Register, Dashboard, Journal, Coach, NotFound
├── schemas/          # Form validation schemas
├── mocks/            # Optional synthetic data and API helpers
└── lib/              # Shared analytics, formatting and storage helpers
```

---

## Authentication

`AuthProvider` wraps the entire app in `main.jsx`. On mount it reads `localStorage` for an access token and calls `GET /api/auth/me/` to rehydrate the user. `tokenService.js` owns all `localStorage` reads/writes for `access` and `refresh` keys.

The Axios instance attaches `Authorization: Bearer <token>` to every request and intercepts 401 responses: it attempts one silent refresh via `POST /api/auth/refresh/`; if that also fails it clears tokens and redirects to `/login`.

`ProtectedRoute` redirects unauthenticated users to `/login`. The `useAuth` hook exposes `{ user, login, logout, loading, isAuthenticated }`.

---

## Journal System

`JournalProvider` sits inside `AuthProvider` and loads journals from `/api/journals/`.
The last selected journal is stored as `last_journal_id`. New code uses
`useJournal()`; `useWorkspace()` remains a compatibility alias for existing hooks.

---

## Pages & Routes

| Route | Page | Description |
|---|---|---|
| `/` | Landing | Marketing landing page |
| `/login` | Login | Auth — JWT login |
| `/register` | Register | Auth — account creation |
| `/dashboard` | Dashboard | Journal selector |
| `/journal/:journalId` | Journal | Trades, analytics, breakdown and custom fields |
| `/coach` | Coach | AI coach |

---

## Trading Journal (`/journal/:journalId`)

The journal page contains the active trades, analytics, breakdown and custom-field
views. Trade forms support notes, screenshots, imports and journal-specific entry
preferences. Analytics use the shared journal history and filters.

---

## Data Fetching Pattern

`useAsyncQuery(fetchFn, deps, { enabled })` is the base async hook — handles loading/error state, cancellation, and a `refetch()` callback. Pass `enabled: false` to suppress the fetch.

Journal hooks use the selected journal ID to scope API requests. Existing hooks may use the `useWorkspace()` compatibility alias.

### API Contract (journal-scoped)

```text
GET/POST              /api/journals/
GET/PATCH/DELETE      /api/journals/{id}/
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
