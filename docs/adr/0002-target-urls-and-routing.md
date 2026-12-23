# 0002. Target URLs and routing

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0, A7

## Context
CATS and SITE are served from separate hosts today. Staff should feel they are in one platform (`epp.gov.bc.ca`), switch apps with one click, and keep using deep links and multiple tabs. Separate hosts also mean separate browser storage: SITE keeps the OIDC user in `localStorage`, CATS in `sessionStorage`, each keyed by authority and client id.

## Decision
- Serve both apps from one host, under path prefixes:
  - `https://epp.gov.bc.ca/cats/*` → CATS frontend
  - `https://epp.gov.bc.ca/site/*` → SITE frontend
  - DEV and TEST use the same paths on their own hosts (for example `dev.epp.gov.bc.ca`, to be confirmed).
- Each app gets its own base path: CATS via Vite `base: '/cats/'`, SITE via `PUBLIC_URL=/site/`, both with a router `basename` and an nginx SPA fallback under the prefix.
- The nav package never hard-codes URLs. Each app passes `catsUrl` and `siteUrl` from its runtime config (`window._env_` for CATS; `REACT_APP_*` for SITE until B1).
- Links to the other app are plain `<a href>` (full page load). Links inside an app go through the app's router.
- Old hosts answer with a 301 to the matching new path, keeping the path and query string.

## Consequences
- Until A7 ships, the header works with the current separate hosts: only the configured URLs change.
- SITE's cart route is `/site/cart` today. Under the `/site/` base path that would become `/site/site/cart`; A6/A7 must decide whether to rename it.
- One OpenShift Route (or Ingress) with path-based rules is needed per environment.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Who owns the `epp.gov.bc.ca` DNS record and the OpenShift Route? Which namespace? | Platform team | |
| DEV and TEST host names? | Platform team | |
| Is a 301 from the old hosts acceptable, and for how long are they kept? | PO / platform team | |
| Are any external systems (emails, reports, other apps) linking to the old hosts? | PO | |
