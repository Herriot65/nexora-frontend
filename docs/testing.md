# Running checks

Install the locked Node dependencies with `npm ci`. Playwright is a declared development dependency. Install its Chromium browser with `npx playwright install chromium`, or set `CHROMIUM_PATH` to a system Chromium executable. On Linux the shared launcher detects `/usr/bin/chromium` automatically.

The real-session check also needs the sibling `tradetrack-backend` checkout and its Python requirements in an isolated virtual environment. Set `BACKEND_PYTHON` to that environment's Python executable. This check creates a temporary SQLite database; it does not use a saved account or production database.

Run all checks:

```sh
BACKEND_PYTHON=/path/to/test-venv/bin/python npm run test:all
```

`test:all` runs lint, unit tests, one production build, then every browser check and benchmark sequentially. The shared runner avoids port conflicts, imposes a per-file timeout, and writes logs and `results.json` to `artifacts/verification`. Do not edit source or rebuild while browser checks run: Vite HMR and replacement build assets can invalidate the test page.

To rerun affected browser files after a fix:

```sh
node tests/run-browser-checks.mjs dropdown-layout-browser.mjs option-picker-browser.mjs
```

Browser tests use synthetic API responses or local fixtures. Auth mocks must include valid user data and CSRF/session endpoints; Axios adapter mocks must include `content-type: application/json`. Keep the response-validation checks enabled.

The latency benchmark measures the current production build using synthetic records and a controlled API delay. It writes `artifacts/latency/tab-latency.json`; it does not invent a comparison with an unavailable baseline build. Visual QA captures pages at desktop, tablet and phone widths in `artifacts/redesign`.

The browser runner marks child processes as CI jobs; the shared launcher adds `--no-sandbox` for these container runs. Direct scripts can opt into the same behavior with `CI=1`. The managed execution sandbox may still need a per-command exception to allow Chromium's system calls.
