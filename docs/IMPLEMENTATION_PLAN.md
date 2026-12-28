# SRS-1828 — Implementation plan: shared nav package → micro-frontend shell

The plan follows the recommendation in [ARCHITECTURE_OPTIONS.md](ARCHITECTURE_OPTIONS.md): ship **Option 1** (a shared nav package served from one domain) first, then move toward **Option 3** (a shell with Module Federation).

Each numbered stage below is written as one Jira subtask: summary, description, acceptance criteria (AC), dependencies and a rough size (S ≈ 1–3 days, M ≈ 1 week, L ≈ 2+ weeks).

**Repos**
- CATS: `nr-epd-digital-services/cats-frontend` (Vite 6, react-oidc-context 3.2)
- SITE: `nr-site-registry/frontend` (CRA 5, react-oidc-context 2.3)
- Platform (new): `nr-unified-platform` holds the nav package, docs and, later, the shell

**Facts the plan relies on**
- Both apps build their nav from `src/app/components/navigation/dto/SideNav.ts` (role-keyed lists) and render it with `SideBar.tsx` / `MobileNavMenu.tsx`.
- The role models differ:
  - CATS `UserRoleType`: `internal | manager | external | not-logged-in`
  - SITE `UserRoleType`: `client | internal | sr | public`
- Both apps read roles from `user.profile.role` (the OIDC token).
- CATS already uses runtime config (`window._env_`, `VITE_*` keys). SITE uses CRA build-time `REACT_APP_*` variables.

---

## Phase A — Option 1: shared nav package and one domain

### A0. Decisions and setup *(S)*
**Description:** Settle the open questions before building anything:
- **Package home and registry.** Decided: publish to GitHub Packages under `@bcgov/srs-platform-nav`, from `bcgov/nr-unified-platform` (ADR 0001).
- **Target URLs.** For example `epp.gov.bc.ca/site/*` and `epp.gov.bc.ca/cats/*`. Confirm who owns the route or ingress and the DNS.
- **Keycloak.** Are CATS and SITE clients in the same realm? Which token roles grant access to each app (the "app access" rule)?
- **Final nav design.** Take the Figma output of the SRS-1828 design work: two-tier header, Search sub-nav pattern.

**AC:** Decisions recorded as short ADRs in `nr-unified-platform/docs/adr/`. Repo created, with CODEOWNERS and branch protection.
**Depends on:** —

### A1. Scaffold the `@bcgov/srs-platform-nav` package *(S)*
**Description:**
- Build: Vite library mode, TypeScript, Vitest + Testing Library.
- Peer dependencies: `react@18`, `react-dom@18`, `@bcgov/design-tokens@3.2.0`.
- Output: ESM + CJS compiled to ES2019, with types. It must **not** use `import.meta` at runtime, so that CRA 5 can consume it.
- Versioning: Changesets.
- CI workflow: lint, test, build, publish on tag.
- Optional: Storybook for design review.

**AC:** Publishing `0.1.0` works. A hello-world component installs and renders in both CATS (Vite) and SITE (CRA) on local branches.
**Depends on:** A0

### A2. Build the `PlatformHeader` component *(M)*
**Description:** Implement the header from the Figma design.
- **Platform bar:** logo and "Environmental Protection Platform" title, plus a slot for utility icons.
- **App switcher (SITE | CATS):** hidden when the user can use only one app, in which case it shows the app name instead.
- **Section tabs:** active state via `aria-current="page"`.
- **Mobile menu:** replaces `MobileNavMenu`.

Proposed API:
```ts
<PlatformHeader
  currentApp="cats"
  apps={[{ id, label, href }]}
  sections={[{ id, label, href, children?, requiredRoles? }]}
  userRoles={string[]}
  renderLink={(item, props) => <RouterLink to={item.href} {...props} />}  // in-app links
  utilities={<…/>}
/>
```
Links to the other app are always plain `<a href>`. Links inside the app go through `renderLink`, so React Router keeps working. Every item is a real link, so middle-click and "open in new tab" work.

**AC:**
- Unit tests cover the role filter, the single-app view, the active section, and links being real `href`s.
- No axe-core violations.
- Keyboard navigation works.
- Stories cover each role scenario.

**Depends on:** A1

### A3. Shared nav config and role resolution *(S)*
**Description:** Move the menus into the package as data, together with `resolvePlatformNav(tokenRoles, env)`. That function returns the apps the user can use and the visible sections for the current app.
- **CATS:** Dashboard, All Applications, Manage › People, Manage › Staff (`manager` only)
- **SITE:** Dashboard, Search (Text / Map), SR Approvals (`sr` only)
- **External SITE roles** (`client`, `public`): keep their current items (Folios, Site Details, Cart). The change must not break external users.
- **App URLs** come from each app's runtime config (`*_CATS_URL`, `*_SITE_URL`), never hard-coded.

**AC:** A table-driven test covers each role combination, including CATS-only, SITE-only, both apps, sr and manager.
**Depends on:** A0 (role mapping), A1

### A4. SITE Search sub-navigation *(S)* — SITE repo
**Description:** Add a Text | Map toggle on the Search pages. `/search` and `/map` keep their own URLs, and the current query carries over when switching between them (query string).
**AC:** Each view is deep-linkable and opens in a new tab. The query survives a switch between Text and Map.
**Depends on:** A2

### A5. Integrate the header into CATS behind a flag *(M)* — CATS repo
**Description:**
- Install from GitHub Packages (ADR 0001): add an `.npmrc` routing `@bcgov` to `npm.pkg.github.com` with `NODE_AUTH_TOKEN`; give the GitHub workflows `packages: read` and the OpenShift build a read token as a build secret; pin `@bcgov/design-tokens` 3.2.0 to its npmjs tarball, since GitHub Packages only has 5.x.
- Add `VITE_PLATFORM_NAV` to `RUNTIME_CONFIG_KEYS`.
- When the flag is on, render `PlatformHeader`, hide `SideBar` and `MobileNavMenu`, and adjust the page layout to full width.
- Map CATS roles to `userRoles` using the existing `isUserOfType`.

**AC:**
- With the flag off, nothing changes.
- With the flag on:
  - every former left-nav destination is still reachable;
  - Staff is visible only to managers;
  - updated tests for `SideBar.test.tsx` / `MobileNavMenu.test.tsx` (or replacement tests) pass;
  - the build passes, locally, in GitHub Actions and in the OpenShift build (package installed from GitHub Packages).

**Depends on:** A2, A3

### A6. Integrate the header into SITE behind a flag *(M)* — SITE repo
**Description:** Same as A5, using the flag `REACT_APP_PLATFORM_NAV`. Keep the cart badge by passing it through the `utilities` slot or a section badge.
**AC:** Same as A5. SR Approvals is visible only to `sr`. Client and public users are unaffected.
**Depends on:** A2, A3, A4

### A7. Serve both apps from one domain *(M)* — both repos + platform team
**Description:**
- **CATS:** Vite `base: '/cats/'`, router `basename`, nginx SPA fallback under `/cats/`.
- **SITE:** `PUBLIC_URL=/site/`, router `basename`, nginx fallback.
- **OpenShift:** a Route or Ingress for `epp.gov.bc.ca` that sends `/cats` and `/site` to the right services (Helm `charts/app`).
- **Keycloak:** update the redirect and logout URIs.
- **Old URLs:** 302 (temporary) redirects from the current hosts, so existing bookmarks and deep links keep working. Not 301: the old hosts serve the standalone apps again as the Phase B fallback (ADR 0002).

**AC:**
- Both apps work under their paths in DEV and TEST.
- Old deep links redirect to the matching new URL.
- Assets and the config script load correctly under the subpath.

**Depends on:** A0

### A8. Single sign-on and session behaviour across apps *(S)*
**Description:**
- Switching apps must not ask for a new login. Use the Keycloak SSO session with silent sign-in (`prompt=none`) on first load.
- Define what logout does. Recommended: log out of both apps (Keycloak end-session).
- Handle the case where a user opens an app they have no access to: show an "access denied" page with a link to the app they can use.

**AC:**
- Moving CATS → SITE → CATS in DEV, in new tabs and in the same tab, never shows a login screen.
- Logout from either app ends both sessions.

**Depends on:** A5, A6, A7

### A9. User testing, rollout and clean-up *(M)*
**Description:**
1. Turn the flag on in TEST.
2. Run a UAT session with SRS staff against the flows in scope 6: login, app switch, sections, Text / Map search, role-restricted items, multiple tabs.
3. Fix what comes out of UAT, then go to PROD.
4. After one stable release, remove the flag and delete `SideBar` / `MobileNavMenu` / `SideNav.ts` from both apps.

**AC:**
- UAT sign-off from the PO.
- The new header is in PROD for both apps.
- The old nav code is removed.

**Depends on:** A8

---

## Phase B — moving toward Option 3 (shell + Module Federation)

Architecture diagrams and spike questions: [PHASE_B_ARCHITECTURE.md](PHASE_B_ARCHITECTURE.md).

These stages can begin after A6 ships. B1–B3 pay off even if B4 ends in "no-go".

The standalone CATS and SITE deployments are kept in every environment, prod included, as the fallback (B6–B8). The cost is accepted: two modes to test, two sets of Keycloak redirect URIs, and the nav package stays an app dependency.

### B1. Migrate SITE from CRA to Vite *(L)* — SITE repo
**Description:**
- Replace `react-scripts` with Vite.
- Move `REACT_APP_*` build-time variables to runtime config (`window._env_`, as CATS does).
- Move Jest to Vitest.
- Update the Dockerfile, nginx config and GitHub workflows.

**AC:**
- Feature parity: all tests pass and the app works in DEV and TEST.
- Build time and bundle size are recorded before and after.

**Depends on:** —

### B2. Align shared dependencies *(M)* — both repos
**Description:**
- Pin the same versions of the federation singletons in the shell and both apps: react, react-dom, react-router-dom.
- Also align @reduxjs/toolkit, react-redux and @bcgov/design-tokens, which are not shared but simpler to maintain together.
- Add a shared Renovate config so the versions stay aligned.

The OIDC libraries need no alignment: under the shell, remotes have no OIDC client (B3). SITE's react-oidc-context 2.3 only matters for its standalone build.

**AC:** The versions match. Both apps pass their tests.
**Depends on:** B1

### B3. Define the host contract and an auth adapter in each app *(M)*
**Description:** Instead of a shared auth package, the shell gives each remote a plain `PlatformHost` object ([PHASE_B_ARCHITECTURE.md](PHASE_B_ARCHITECTURE.md), section 4): `auth` (`getUser`, `getAccessToken`, `signIn`, `signOut`, `onChange`), `config` and `basePath`.
- Document contract v1 and its versioning rules in this repo. Remotes copy the types; nothing is installed.
- In each app, route every auth read through one adapter: `getUser`, `isUserOfType`, the Apollo auth link and REST helpers read from `PlatformHost`, not from OIDC storage.
- In standalone mode the app builds the same `PlatformHost` from its own `AuthProvider`, so pages have one code path.

**AC:** No page or helper reads OIDC storage or `useAuth()` directly. Role checks and API calls work through the adapter in standalone mode, with tests that pass a fake `PlatformHost`.
**Depends on:** B2

### B4. Module Federation spike and go/no-go *(M)*
**Description:** Build a proof of concept:
- a minimal shell (Vite + `@module-federation/vite`) that loads CATS as a remote;
- shared singletons: react, react-dom and react-router-dom only. The nav package and the OIDC client are in the shell only; remotes get auth and config through the host contract (B3).

Measure:
- cold-load size and time;
- behaviour when the shell and a remote are on different versions;
- how the Redux stores coexist (one per remote, or a shared one);
- the effect on CI/CD and on local dev.

**AC:** An ADR with a go/no-go decision and the measurements. If no-go, Phase A remains the end state.
**Depends on:** B1, B2, B3

### B5. Build and deploy the shell app *(L)* — platform repo
**Description:** Build `srs-platform-shell`, which owns:
- the OIDC provider, and the `PlatformHost` object it passes to each remote (B3);
- `PlatformHeader`;
- the top-level routes `/cats/*` and `/site/*`, which lazy-load the remotes;
- error boundaries and an "app unavailable" fallback.

It also needs a Helm chart, an OpenShift deploy and a GitHub workflow.
**AC:** The shell is deployed to DEV and serves the header with placeholder remotes. Its health checks pass.
**Depends on:** B4 (go)

### B6. Turn CATS into a remote *(M)* — CATS repo
**Description:**
- Expose the CATS pages only, as route objects (`./routes`) that the shell mounts under `/cats` and renders in its layout's `<Outlet/>`. No layout, header, navigation or auth provider in the remote; its Redux store and Apollo client wrap its pages.
- Keep the Phase A standalone build (its own header) as the fallback in all environments, including prod. One build and one image serve both modes, both under the `/cats/` base path ([PHASE_B_ARCHITECTURE.md](PHASE_B_ARCHITECTURE.md), section 5).
- Only the standalone entry imports `@bcgov/srs-platform-nav`: add an ESLint `no-restricted-imports` rule on the pages and routes, and a build check that no remote chunk contains `srs-pnav`.
- CI covers both modes: unit tests with a fake `PlatformHost`, e2e smoke tests of the standalone build and of the pages in a minimal test shell, and a contract-version check.
- Publish `remoteEntry.js` per environment.

**AC:** CATS works inside the shell and standalone, from the same image. Deep links and new tabs work in both modes. The nav-boundary check passes.
**Depends on:** B5

### B7. Turn SITE into a remote *(M)* — SITE repo
**Description:** Same as B6, for SITE.
**AC:** Same as B6.
**Depends on:** B5

### B8. Switch traffic to the shell, keep standalone as the fallback *(M)*
**Description:**
1. Point the `epp.gov.bc.ca` route at the shell.
2. Keep the standalone deployments and routes in every environment, prod included, as the fallback. The shell's "app unavailable" page links to them.
3. Add monitoring for remote load failures and version skew, and for both modes.
4. Document the switch-back procedure: send users to the standalone hosts; nothing is redeployed.

Removing the standalone mode is a separate, later decision with its own ADR.

**AC:**
- PROD traffic goes through the shell.
- The standalone fallback works in prod, and the switch-back procedure is tested.

**Depends on:** B6, B7

---

## Order of work and parallel tracks
```
A0 ─┬─ A1 ─ A2 ─┬─ A3 ─┬─ A5 ─┐
    │           └─ A4 ─┴─ A6 ─┼─ A8 ─ A9
    └──────── A7 ─────────────┘
B1 ─ B2 ─ B3 ─ B4 ─ B5 ─┬─ B6 ─┬─ B8
                        └─ B7 ─┘
```
- A7 (routing and domain) can run alongside A1–A6 because it is mostly platform and infrastructure work.
- B1 (SITE to Vite) can start at any time. It has no dependency on Phase A.
- Rough size: Phase A ≈ 6–8 weeks for one or two developers. Phase B ≈ 3–4 months, depending on the B4 decision.

## Risks
| Risk | Mitigation |
|---|---|
| The two apps use different Keycloak clients or realms, so SSO doesn't carry across | Settle in A0; if needed, use a shared realm session with silent sign-in (A8) |
| CRA can't consume the package's build output | Ship compiled ES2019 with no `import.meta`, and test in A1 |
| Moving the apps to subpaths breaks bookmarks | 302 redirects from the old hosts (A7); in Phase B they serve the standalone fallback |
| Staff can't find features once the left nav is gone | A9 user testing covers every old left-nav item (in scope 4) |
| Federation version skew breaks the app at runtime | Pinned singletons (B2), and a go/no-go ADR before committing (B4) |
| The standalone and remote modes drift apart | One build and one set of pages for both; nav-boundary check; CI tests both modes (B6, B7) |
