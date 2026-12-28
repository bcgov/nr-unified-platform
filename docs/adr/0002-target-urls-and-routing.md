# 0002. Target URLs and routing

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0; Phase B B5–B8 (A7 moved there)

## Context
CATS and SITE are served from separate hosts today. Staff should feel they are in one platform (`epp.gov.bc.ca`), switch apps with one click, and keep using deep links and multiple tabs. Separate hosts also mean separate browser storage: SITE keeps the OIDC user in `localStorage`, CATS in `sessionStorage`, each keyed by authority and client id.

## Decision
- **Phase A keeps the current hosts.** Each app links to the other with the full URL from its runtime config. No URLs change, so there are no redirects. (Team decision, 2026-12-28: the one-domain move, formerly A7, comes with the Phase B shell.)
- **Phase B** serves both apps from one host, under path prefixes:
  - `https://epp.gov.bc.ca/cats/*` → CATS frontend
  - `https://epp.gov.bc.ca/site/*` → SITE frontend
  - DEV and TEST use the same paths on their own hosts (for example `dev.epp.gov.bc.ca`, to be confirmed).
- Each app gets its own base path when it becomes a remote (B6, B7): CATS via Vite `base: '/cats/'`, SITE via `PUBLIC_URL=/site/`, both with a router `basename` and an nginx SPA fallback under the prefix.
- The nav package never hard-codes URLs. Each app passes `catsUrl` and `siteUrl` from its runtime config (`window._env_` for CATS; `REACT_APP_*` for SITE until B1).
- Links to the other app are plain `<a href>` (full page load). Links inside an app go through the app's router.
- The current hosts are never redirected to `epp.gov.bc.ca`: they keep serving the standalone apps as the fallback. On those hosts, nginx redirects unprefixed paths to the base path (`/applications` → `/cats/applications`), so bookmarks keep working.
- **Phase B (dual mode):** the shell serves `epp.gov.bc.ca/cats/*` and `/site/*`. The standalone apps stay on their own hosts in every environment, prod included, as the fallback, under the **same base paths** `/cats/` and `/site/` (with `/` redirecting there), so one app image serves both modes ([PHASE_B_ARCHITECTURE.md](../PHASE_B_ARCHITECTURE.md), section 5).

## Consequences
- In Phase A the header works with the current separate hosts: only the configured URLs change. Each host has its own browser storage, so logout in one app reaches the other only at its next token renewal (A8).
- SITE's cart route is `/site/cart` today. Under the `/site/` base path that would become `/site/site/cart`; B7 must decide whether to rename it.
- In Phase B, one OpenShift Route (or Ingress) with path-based rules is needed per environment, plus the standalone Routes on the current hosts.
- Keycloak needs redirect URIs for `epp.gov.bc.ca` and for each standalone host.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Who owns the `epp.gov.bc.ca` DNS record and the OpenShift Route? Which namespace? (needed by B5) | Platform team | |
| DEV and TEST host names? | Platform team | |
| How long is the standalone fallback kept in prod after B8? | PO / platform team | Kept for now (team decision, 2026-12-28); removal needs its own ADR. |
| Are any external systems (emails, reports, other apps) linking to the old hosts? | PO | |
