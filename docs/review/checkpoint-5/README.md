# Checkpoint 5 — review evidence

[Complete consolidated report](https://github.com/Herriot65/tradetrack-backend/blob/feat/phase-a-foundation/docs/CHECKPOINT_5_REPORT.md). Existing `feat/phase-a-foundation` branches, draft [frontend PR #6](https://github.com/Herriot65/tradetrack-frontend/pull/6) and [backend PR #3](https://github.com/Herriot65/tradetrack-backend/pull/3). No merge, deployment or production-data access. All screenshots/data are synthetic.

## Before and after results

| Check | Before | After |
|---|---|---|
| Full PostgreSQL | [253 pass / 21 Coach failures](results/backend-before-summary.txt) | [284 pass / 0 fail](results/backend-final.txt) |
| Cloud-draft baseline | [Plan timeout](results/cloud-before.txt) | [Two-device conflict/offline/retry/cleanup pass](results/cloud-after.txt) |
| New-trade cloud recovery | [Cross-device recovery timeout](results/cloud-new-before.txt) | [Real Django/PostgreSQL pass](results/real-drafts.txt), [detailed cases](results/real-draft-cases.json) |
| Theme | [Login fixture timeout](results/theme-before.txt) | [Current authentication/settings/keyboard/mobile assertions pass](results/theme-after.txt) |
| Serial browser targets | [Initial sweep including failures](results/serial/results.json) | [Latest passing results for all 24 targets](results/browser-summary.json) |

Intermediate `repaired`, `repaired-final` and `repaired-last` logs are retained in results. A final dedicated [image-placement run](results/image-placement-final.txt) resolves stale release coordinates without changing application drag logic or deleting assertions. Passing results are selected explicitly by latest executed suite run; this is not a claim that the first sweep was green.

[Unit tests](results/unit.txt) · [ESLint](results/lint.txt) · [Production build](results/build.txt) · [Global financial/query fixtures](results/global-query.txt) · [Fresh migrations](results/migrate.txt) · [Existing-data migration rehearsal](results/migration-rehearsal.txt) · [Migration consistency](results/migration-check.txt) · [Unsilenced deployment-check warnings](results/deploy-check.txt) · [Bundle measurements](results/bundle.json) · [Implementation file inventory](results/implementation-files.txt).

## Real draft recovery on mobile

![Recovered custom field and origin-aware EUR entry](real-draft-recovery-mobile.png)

![Recovered notes and private synthetic attachment](real-draft-notes-mobile.png)

The real test uses four independent authenticated contexts and a same-browser user switch. Private draft image bytes go through Django/PostgreSQL. The image is explicitly removed before trade submission to avoid any production external-storage call; completed-trade screenshot/upload retry behavior is separately tested with isolated storage fixtures.

## Visual stability and controls

[Unchanged dark mobile equity](equity-dark-mobile.png) · [Unchanged global light desktop equity](global-equity-light-desktop.png) · [320px login controls](theme-login-320.png) · [Custom fields at 320px](custom-field-320.png) · [Coach desktop](coach-desktop.png) · [Read-only local review tool](sample-preview-mobile.png).

[All 32 chart-view values match Checkpoint 4](results/chart-value-comparison.json), with [view metadata](results/chart-manifest.json). The current soft-green, adaptive geometry, exact R subtitle and original neighboring panels remain. Product visual approval is separate.

## Reproduce independently

Use sibling frontend/backend checkouts on the documented branches. Requirements: project Python/Node dependencies, PostgreSQL 16, Playwright and a compatible installed Chromium/Chrome. `PLAYWRIGHT_MODULE` optionally points to an absolute module exporting `chromium`; the managed workspace used `/workspace/.tradetrack/playwright.mjs` to select `/usr/bin/chromium`. These are test-environment prerequisites, not new application dependencies.

Start a **disposable local database only** (never production), using the test URL below. The real browser seed scripts assert this exact database name, local host and port before modifying synthetic records:

```sh
docker run -d --rm --name nexora-checkpoint5-postgres \
  -e POSTGRES_USER=nexora_test -e POSTGRES_PASSWORD=isolated-checkpoint-test \
  -e POSTGRES_DB=nexora_checkpoint -p 127.0.0.1:55433:5432 postgres:16
```

From backend:

```sh
export DATABASE_URL=postgresql://nexora_test:isolated-checkpoint-test@127.0.0.1:55433/nexora_checkpoint
python manage.py migrate --noinput
python manage.py makemigrations --check --dry-run
python -m pytest -q
python -m pytest -q -s tests/test_global_scope.py
python -m pytest -q tests/test_journal_archive_migration.py
```

From frontend, using the backend virtualenv Python for `BACKEND_PYTHON`:

```sh
npm test
npm run lint
npm run build
export BACKEND_PYTHON=/absolute/path/to/backend/venv/bin/python
# Optional if Playwright is supplied outside the checkout:
export PLAYWRIGHT_MODULE=/absolute/path/to/playwright-wrapper.mjs
node tests/phase-a-regression.mjs journal-configuration-browser phase-a-navigation-browser \
  trade-browser trades-list-browser custom-fields-browser rich-notes-browser \
  image-placement-browser image-review-browser entry-preferences-browser \
  new-entry-actions-browser journal-draft-ux-browser analytics-controls-browser \
  currency-scroll-browser coach-browser coach-settings-browser language-browser \
  auth-routing-browser session-browser global-journal-browser equity-reference-browser \
  equity-edge-browser chart-scenarios-browser custom-field-actions-browser image-text-browser
node tests/theme-browser.mjs
node tests/cloud-drafts-browser.mjs
node tests/real-drafts-browser.mjs
```

Run Vite-based suites serially; avoid running another test server sharing its optimizer cache. Use `REGRESSION_RESULTS` to retain a separate output directory for retries. Real session tests use temporary SQLite plus real Django/CSRF; the full backend/global/real-draft and migration-specific checks use isolated PostgreSQL. No paid providers are called.

A local visual alternative requires no Django/production account: `node scripts/sample-preview.mjs`, then open `http://localhost:3000/dashboard?journal=1` on that same computer. It labels synthetic data and rejects mutations with 405. [Instructions](../../../scripts/README.md). It does not replace real persistence/security acceptance or prove the hosted portal works.

After testing, remove only your disposable container: `docker rm -f nexora-checkpoint5-postgres`.

## Remaining limits

[WebKit installation denied by download policy](results/webkit-install.txt): no Safari-engine/physical-iPhone coverage claimed. [Hosted probe blocked](results/preview-gateway.txt): local HTTP 200 does not prove external availability; user-observed portal 503 remains unresolved. No retained platform diagnostic captures were available. Local `check --deploy` warnings require actual intended deployment configuration review; production settings were not inspected or changed.

Checkpoint 6 must independently review the fixes/results, current product visual acceptance, deployment security configuration, migration/rollback plan and coordinated release decision. Existing Coach chats are active-session/download only; persistent server conversation storage remains an explicitly documented product limit, not a newly implemented feature.
