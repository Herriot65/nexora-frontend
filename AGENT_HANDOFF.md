# Nexora repository handoff

## Project context

Nexora is a trading journal and performance analytics product. This repository is the React 19/Vite frontend. The companion API is in [`nexora-backend`](https://github.com/Herriot65/nexora-backend). The local working directory may still be named `tradetrack-frontend`; GitHub's current repository name is `Herriot65/nexora-frontend`.

The frontend uses React Router, Tailwind, shadcn/Radix components, Recharts, and Axios. Its main areas are the landing page, authenticated workspace and journal, analytics/performance hub, and AI Coach. See `README.md` for setup and `tests/README.md` for browser and performance workflows.

## Recent work and hosting context

- The README title and AI Coach backend link were updated for Nexora.
- `package.json` and `package-lock.json` now identify the package as `nexora-frontend`.
- Render's Frankfurt blueprint in the companion backend was updated to point at `Herriot65/nexora-backend`.
- Vercel has a project named `nexora` with a ready deployment. Its project detail response did not expose the Git connection, so the linked repo has not been verified. The project still lists the legacy `tradetrack-frontend-psi.vercel.app` domain.
- Both Render backend services were confirmed connected to `Herriot65/nexora-backend` on `main`.
- These changes are local and uncommitted. Do not assume they have been pushed.

## Audit notes

- No Git conflict markers were found. Runs of `====` in API files are comment separators, not conflict markers.
- `src/assets/react.svg` and `src/assets/vite.svg` have no references in the searched app sources, docs, or public files. They are likely unused Vite starter assets; confirm before deleting.
- Geist Mono font files and `OFL.txt` are documented in `src/assets/fonts/README.md` as retained provenance, so their lack of runtime use is intentional unless that policy changes.
- No TODO/FIXME/XXX/HACK markers were found in `src`, `tests`, or `docs`.
- Legacy strings remain in test fixtures, sibling checkout paths, benchmark temp paths, and the Vercel-to-Render URL. Some are compatibility identifiers or current service/domain names, so do not replace them mechanically.

## Suggested next steps

1. Confirm whether the two unused template SVGs can be removed.
2. Verify Vercel's Git connection in project settings; current API details did not show it.
3. Decide whether to migrate the legacy Vercel domain and Render service names/URL. The current frontend rewrite still targets `tradetrack-backend-frankfurt-fxf1.onrender.com`.
4. Update remaining user-facing repository references and descriptions after agreeing on concise repo descriptions.
5. Review `git status` before continuing; the README/package metadata edits above are pending locally.
