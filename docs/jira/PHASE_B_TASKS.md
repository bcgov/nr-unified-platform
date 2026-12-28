# Phase B: Jira task list

Source: [IMPLEMENTATION_PLAN.md](../IMPLEMENTATION_PLAN.md) (B1-B8) and [PHASE_B_ARCHITECTURE.md](../PHASE_B_ARCHITECTURE.md).
Import: [phase-b-import.csv](phase-b-import.csv). Diagrams to attach: [../diagrams/phase-b/](../diagrams/phase-b/) (Jira does not render Mermaid).

Order: `B1 → B2 → B3 → B4 → B5 → (B6 ∥ B7) → B8`. B4 is a go/no-go gate: on no-go, close B5-B8.

## Epic: Phase B: unified platform shell with Module Federation

- Move CATS and SITE under one shell app (srs-platform-shell) at epp.gov.bc.ca. The shell owns sign-in, routing, the page layout and all navigation; CATS and SITE become Module Federation remotes that expose pages only.
- The standalone CATS and SITE deployments stay in every environment, prod included, as the fallback. One build and one image per app serve both modes.
- Architecture and diagrams: https://github.com/bcgov/nr-unified-platform/blob/main/docs/PHASE_B_ARCHITECTURE.md
- Plan (stages B1-B8): https://github.com/bcgov/nr-unified-platform/blob/main/docs/IMPLEMENTATION_PLAN.md
- Starts after Phase A ships (A6). B1-B3 pay off even if the B4 spike ends in no-go.
- Attach: all 7 diagrams in docs/diagrams/phase-b/

| Key | Task | Size | Repo | Depends on |
|---|---|---|---|---|
| B1 | Migrate SITE from CRA to Vite | L | nr-site-registry | - |
| B2 | Align shared dependencies across CATS and SITE | M | both app repos | B1 |
| B3 | Host contract (PlatformHost v1) and an auth adapter in each app | M | platform repo + both app repos | B2 |
| B4 | Module Federation spike and go/no-go ADR | M | platform repo | B1, B2, B3 |
| B5 | Build and deploy the shell app (srs-platform-shell) | L | platform repo | B4 (go) |
| B6 | CATS: remote and standalone from one build | M | nr-epd-digital-services | B5 |
| B7 | SITE: remote and standalone from one build | M | nr-site-registry | B5 |
| B8 | Switch traffic to the shell, keep standalone as the prod fallback | M | platform + OpenShift | B6, B7 |

## B1. Migrate SITE from CRA to Vite (L)

**Repo:** nr-site-registry · **Depends on:** -

- Replace react-scripts with Vite, as CATS uses.
- Move REACT_APP_* build-time variables to runtime config (window._env_ from config.js).
- Move Jest to Vitest.
- Update the Dockerfile, nginx config and GitHub workflows.
- Can start any time; no dependency on Phase A.

**Acceptance criteria**

- Feature parity: all tests pass; the app works in DEV and TEST.
- Build time and bundle size are recorded before and after.

**Sub-tasks**

- B1.1 SITE: replace react-scripts with Vite: Vite config, index.html entry, dev server, path aliases, SVG/asset imports.
- B1.2 SITE: move REACT_APP_* to runtime config.js: Read config from window._env_ like CATS; add the OpenShift configmap entries per environment.
- B1.3 SITE: move Jest to Vitest: Port the test setup and mocks; all tests pass.
- B1.4 SITE: update Dockerfile, nginx and workflows for Vite: Record build time and bundle size before and after.

## B2. Align shared dependencies across CATS and SITE (M)

**Repo:** both app repos · **Depends on:** B1

- Pin the same versions of the federation singletons in both apps (and later the shell): react, react-dom, react-router-dom.
- Also align @reduxjs/toolkit, react-redux and @bcgov/design-tokens.
- Add a shared Renovate config so the versions stay aligned.
- No OIDC library alignment is needed: remotes have no OIDC client under the shell.

**Acceptance criteria**

- The versions match in both apps.
- Both apps pass their tests.

**Sub-tasks**

- B2.1 Pin react, react-dom, react-router-dom to the same versions in CATS and SITE
- B2.2 Shared Renovate config for the aligned dependencies

## B3. Host contract (PlatformHost v1) and an auth adapter in each app (M)

**Repo:** platform repo + both app repos · **Depends on:** B2

- Instead of a shared auth package, the shell passes each remote a plain PlatformHost object: auth (getUser, getAccessToken, signIn, signOut, onChange), config and basePath.
- Remotes copy the types; nothing is installed.
- In each app, route every auth read through one adapter: getUser, role checks, the Apollo auth link and REST helpers read from PlatformHost, not from OIDC storage.
- In standalone mode the app builds the same PlatformHost from its own AuthProvider, so pages have one code path.
- Contract: https://github.com/bcgov/nr-unified-platform/blob/main/docs/PHASE_B_ARCHITECTURE.md (section 4).

**Acceptance criteria**

- No page or helper reads OIDC storage or useAuth() directly.
- Role checks and API calls work through the adapter in standalone mode, with tests that pass a fake PlatformHost.

**Attach:** `03-module-composition.png`

**Sub-tasks**

- B3.1 Document PlatformHost contract v1 and its versioning rules: In nr-unified-platform: the TypeScript types, the contractVersion rule, and how remotes check it.
- B3.2 CATS: auth adapter over PlatformHost: getUser, role checks, Apollo auth link and REST helpers go through the adapter; standalone builds PlatformHost from its AuthProvider.
- B3.3 SITE: auth adapter over PlatformHost: Same as CATS; replaces direct localStorage/useAuth reads.

## B4. Module Federation spike and go/no-go ADR (M)

**Repo:** platform repo · **Depends on:** B1, B2, B3

- Proof of concept: a minimal shell (Vite + @module-federation/vite) that loads CATS as a remote.
- Shared singletons: react, react-dom, react-router-dom only. Nav and OIDC live in the shell only.
- Measure cold-load size and time, behaviour with shell/remote version skew, how the Redux stores coexist, and the effect on CI/CD and local dev.
- Spike questions: https://github.com/bcgov/nr-unified-platform/blob/main/docs/PHASE_B_ARCHITECTURE.md (Research findings).

**Acceptance criteria**

- An ADR (0006) with a go/no-go decision and the measurements.
- If no-go, Phase A remains the end state and B5-B8 are closed.

**Attach:** `02-runtime-view.png`, `03-module-composition.png`

**Sub-tasks**

- B4.1 Spike: minimal shell loading CATS as a remote: Throwaway code; mf-manifest.json, registerRemotes/loadRemote from runtime config.
- B4.2 Spike: measurements: Cold-load size/time, version skew, Redux coexistence, CI/CD and local dev impact.
- B4.3 ADR 0006: Module Federation go/no-go

## B5. Build and deploy the shell app (srs-platform-shell) (L)

**Repo:** platform repo · **Depends on:** B4 (go)

- The shell owns the OIDC provider and the PlatformHost it passes to each remote, the platform header (nav package bundled here only), the top-level routes /cats/* and /site/* that lazy-load the remotes, error boundaries and an "app unavailable" page linking to the standalone app.
- One domain (moved from Phase A, A7): epp.gov.bc.ca DNS and a path-based Route per environment; Keycloak redirect and logout URIs for the shell.
- Runtime config.js per environment: remote URLs, standalone URLs, Keycloak settings, per-app config passed in host.config.
- Helm chart, OpenShift deploy and a GitHub workflow.

**Acceptance criteria**

- The shell is deployed to DEV and serves the header with placeholder remotes.
- Health checks pass.

**Attach:** `02-runtime-view.png`, `05-request-flow.png`, `06-build-promote-configure.png`

**Sub-tasks**

- B5.1 Domain: epp.gov.bc.ca DNS, Route owner and namespace, DEV/TEST host names: Moved from Phase A (A7); ADR 0002 open questions.
- B5.2 Shell: app scaffold, OIDC provider, PlatformHost, layout and routes: Includes error boundary and the "app unavailable" page with the standalone link.
- B5.3 Shell: runtime config.js and remote registration: registerRemotes/loadRemote from config.js; errorLoadRemote drives the fallback page.
- B5.4 Keycloak: shell client and redirect URIs per environment: Keep cats-web and site-web for the standalone apps.
- B5.5 OpenShift: path-based Route for epp.gov.bc.ca: / to the shell; /cats/ and /site/ assets to the app pods.
- B5.6 Shell: Helm chart, OpenShift deploy and GitHub workflow; deploy to DEV

## B6. CATS: remote and standalone from one build (M)

**Repo:** nr-epd-digital-services · **Depends on:** B5

- Move CATS under the /cats/ base path (moved from Phase A, A7). On the standalone host, unprefixed paths redirect to /cats/ so bookmarks keep working.
- Expose the CATS pages only, as route objects (./routes, createRoutes(host)) rendered in the shell's Outlet. No layout, header, navigation or auth provider in the remote.
- Keep the standalone build (Phase A header) as the fallback in all environments, prod included. One image serves both modes under /cats/.
- Only the standalone entry imports @bcgov/srs-platform-nav: ESLint no-restricted-imports on pages and routes, plus a build check that no remote chunk contains srs-pnav.
- CI covers both modes.
- Dual mode: https://github.com/bcgov/nr-unified-platform/blob/main/docs/PHASE_B_ARCHITECTURE.md (section 5).

**Acceptance criteria**

- CATS works inside the shell and standalone, from the same image.
- Deep links and new tabs work in both modes.
- The nav-boundary check passes.

**Attach:** `04-dual-mode.png`

**Sub-tasks**

- B6.1 CATS: serve under the /cats/ base path: Moved from Phase A (A7): Vite base, router basename, nginx fallback; redirect unprefixed paths on the standalone host; update Keycloak redirect URIs.
- B6.2 CATS: split into standalone entry and createRoutes(host): Standalone main.tsx builds PlatformHost from its AuthProvider and renders the Phase A layout.
- B6.3 CATS: Module Federation remote build exposing ./routes: remoteEntry.js and mf-manifest.json in the same image.
- B6.4 CATS: nav-boundary lint rule and build check
- B6.5 CATS: dual-mode CI: Unit tests with a fake PlatformHost; e2e smoke of the standalone build and of the pages in a minimal test shell; contract-version check.
- B6.6 CATS: OpenShift routes for both modes: epp Route path /cats/ to the CATS pods; standalone Route kept.

## B7. SITE: remote and standalone from one build (M)

**Repo:** nr-site-registry · **Depends on:** B5

- Same as B6, for SITE under /site/ (PUBLIC_URL=/site/). Decide the name of the /site/cart route, which would otherwise become /site/site/cart.

**Acceptance criteria**

- Same as B6.

**Attach:** `04-dual-mode.png`

**Sub-tasks**

- B7.1 SITE: serve under the /site/ base path: Moved from Phase A (A7): PUBLIC_URL, router basename, nginx fallback; redirect unprefixed paths on the standalone host; decide the /site/cart route name; update Keycloak redirect URIs.
- B7.2 SITE: split into standalone entry and createRoutes(host)
- B7.3 SITE: Module Federation remote build exposing ./routes
- B7.4 SITE: nav-boundary lint rule and build check
- B7.5 SITE: dual-mode CI
- B7.6 SITE: OpenShift routes for both modes

## B8. Switch traffic to the shell, keep standalone as the prod fallback (M)

**Repo:** platform + OpenShift · **Depends on:** B6, B7

- Point the epp.gov.bc.ca route at the shell, environment by environment.
- Keep the standalone deployments and routes in every environment, prod included. The shell's "app unavailable" page links to them.
- Monitoring for remote load failures and version skew, for both modes.
- Document the switch-back procedure: send users to the standalone hosts; nothing is redeployed.
- Removing standalone is a separate, later decision with its own ADR.

**Acceptance criteria**

- PROD traffic goes through the shell.
- The standalone fallback works in prod, and the switch-back procedure is tested.

**Attach:** `02-runtime-view.png`, `07-roadmap.png`

**Sub-tasks**

- B8.1 Route epp.gov.bc.ca to the shell in DEV and TEST
- B8.2 Monitoring for both modes: Remote load failures, version skew, standalone health.
- B8.3 Switch-back runbook and rehearsal
- B8.4 PROD cutover and sign-off
