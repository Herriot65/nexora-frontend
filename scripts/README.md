# Reproducible visual review without the hosted portal

From this frontend checkout after `npm ci`:

```sh
node scripts/sample-preview.mjs
```

Open `http://localhost:3000/dashboard?journal=1` or
`http://localhost:3000/analytics?journal=all` **on the same computer**.
Set `PREVIEW_PORT=3002` if 3000 is occupied. This is a development server,
not a production deployment or publicly published site.

The current application renders synthetic, clearly labelled sample data. Its local
API adapter rejects writes with 405. It does not authenticate against or contact
the production backend. This mode is for visual inspection; use the real-Django
browser suites to validate persistence, security, imports and financial contracts.

For Cloud owner access, port 3000 must have a configured HTTP preview and the
server binds to 0.0.0.0. The exact hosted URL comes from environment status.
A local HTTP 200 does not establish that the hosted gateway works. The reported
portal 503 remains unresolved; this local command is an independent alternative,
not a claimed fix to the Cloud gateway.
