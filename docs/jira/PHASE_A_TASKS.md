# Phase A: Jira task list

Source: [IMPLEMENTATION_PLAN.md](../IMPLEMENTATION_PLAN.md) (A0-A9). Import: [phase-a-import.csv](phase-a-import.csv).

Existing tickets SRS-1847, SRS-1848 and SRS-1849 move into the epic. Today they are sub-tasks of SRS-1828, so convert each to a Story or Task first (sub-tasks can't sit directly under an epic). The CSV creates only the epic and the new stories; add the sub-tasks listed for the existing tickets by hand.

Order: `SRS-1847 → A1P → SRS-1848 → SRS-1849`, with `A4` after the design question is answered. A7 (one domain) moved to the Phase B epic.

## Epic: Phase A: unified top navigation in CATS and SITE (shared nav package)

- Replace the per-app side navigation in CATS and SITE with one platform header from the shared package @bcgov/srs-platform-nav, behind a feature flag in each app, with single sign-on between the apps on their current hosts. URLs don't change; one domain (epp.gov.bc.ca, formerly A7) comes with the shell in Phase B.
- Package and docs: https://github.com/bcgov/nr-unified-platform/blob/main
- Plan (stages A0-A9): https://github.com/bcgov/nr-unified-platform/blob/main/docs/IMPLEMENTATION_PLAN.md
- Architecture and diagrams: https://github.com/bcgov/nr-unified-platform/blob/main/docs/PHASE_A_ARCHITECTURE.md
- Attach to the epic: the 7 PNGs in docs/diagrams/phase-a/ (Jira does not render Mermaid).
- Design: SRS-1828 (Figma) and ADR 0004 (nav design).
- Phase B (shell + Module Federation) starts after this epic's CATS and SITE integration ships.

| Key | Story | Plan | Size | Depends on | Status |
|---|---|---|---|---|---|
| SRS-1847 | Option 1: Shared Nav Package - Build the package | A0, A1, A2, A3 | M | - | Done |
| A1P | Publish @bcgov/srs-platform-nav 0.1.0 to GitHub Packages | A1 (publish AC), A5 (registry access) | S | SRS-1847 | new |
| SRS-1848 | Option 1: Shared Nav Package - implement in CATS and SITE | A5, A6 | M+M | SRS-1847, A1P | In Progress |
| A4 | SITE: Search Text \| Map sub-navigation | A4 | S | SRS-1847; ADR 0004 open question | new |
| SRS-1849 | Option 1: Shared Nav Package - Single sign on and User Testing | A8, A9 | S+M | SRS-1848 | To Do |

## SRS-1847. Option 1: Shared Nav Package - Build the package (existing, move in)

**Plan:** A0, A1, A2, A3 · **Repo:** nr-unified-platform · **Depends on:** -

- Decisions recorded as ADRs 0001-0005; package scaffolded; PlatformHeader, AppNav, UserMenu and resolvePlatformNav built and tested (161 tests).

## A1P. Publish @bcgov/srs-platform-nav 0.1.0 to GitHub Packages (new)

**Plan:** A1 (publish AC), A5 (registry access) · **Repo:** nr-unified-platform · **Depends on:** SRS-1847

- Merge the open "Version Packages" PR (changeset-release/main) to publish 0.1.0.
- Settle package visibility: publishConfig.access and .changeset/config.json say "restricted" while the README calls the package public; pick one and make them match.
- Document the OpenShift build token for GitHub Packages as a build secret mounted at build time (for example RUN --mount=type=secret), never as a BuildConfig env or image layer.
- Blocks SRS-1848: the CATS branch installs a vendored tarball until 0.1.0 is published.

**Acceptance criteria**

- 0.1.0 is installable with a PAT (read:packages) locally and with GITHUB_TOKEN (packages: read) in GitHub Actions.
- The visibility setting is consistent across package.json, the changeset config and the docs.
- The OpenShift token approach is documented in ADR 0001.

**Sub-tasks**

- Merge the Version Packages PR and verify the 0.1.0 publish
- Make the package visibility consistent (restricted vs public): package.json publishConfig.access, .changeset/config.json, README, ADR 0001.
- Document the OpenShift build secret for GitHub Packages: Secret mounted at build time; the token never ends up in an image layer.

## SRS-1848. Option 1: Shared Nav Package - implement in CATS and SITE (existing, move in)

**Plan:** A5, A6 · **Repo:** nr-epd-digital-services, nr-site-registry · **Depends on:** SRS-1847, A1P

- CATS: render the platform header when VITE_PLATFORM_NAV is on; hide SideBar and MobileNavMenu; full-width layout. Work in progress on branch feat/SRS-1848-platform-nav (vendored tarball for now).
- SITE: the same behind REACT_APP_PLATFORM_NAV; keep the cart badge via the utilities slot; clients and the public keep today's header.
- Both apps install the package from GitHub Packages: .npmrc, packages: read in workflows, build secret in OpenShift; design-tokens 3.2.0 pinned to its npmjs tarball.

**Acceptance criteria**

- With the flag off, nothing changes.
- With the flag on: every former left-nav destination is still reachable; Staff is visible only to managers; SR Approvals only to sr; client and public users are unaffected.
- The build passes locally, in GitHub Actions and in the OpenShift build.

**Sub-tasks** (add by hand)

- CATS: platform header behind VITE_PLATFORM_NAV: Finish the branch: build check, tests, PR.
- CATS: install from GitHub Packages: Replace the vendored tarball; .npmrc, workflow permissions, OpenShift build secret.
- SITE: platform header behind REACT_APP_PLATFORM_NAV: Staff layout only; cart badge via utilities; client/public header unchanged.
- SITE: install from GitHub Packages: Same as CATS.
- Config: enable the flag and app URLs in DEV for both apps: Runtime config entries per environment.

## A4. SITE: Search Text | Map sub-navigation (new)

**Plan:** A4 · **Repo:** nr-site-registry · **Depends on:** SRS-1847; ADR 0004 open question

- Add a Text | Map toggle on the Search pages. /search and /map keep their own URLs; the current query carries over when switching (query string).
- Confirm with the PO/designer first: ADR 0004 drops the separate search links from the header, so the toggle may be the only way between the two views.

**Acceptance criteria**

- Each view is deep-linkable and opens in a new tab.
- The query survives a switch between Text and Map.

## SRS-1849. Option 1: Shared Nav Package - Single sign on and User Testing (existing, move in)

**Plan:** A8, A9 · **Repo:** both app repos · **Depends on:** SRS-1848

- The apps stay on their current hosts; the Keycloak SSO session cookie carries across them.
- Switching apps never asks for a new login: the other app signs in with a top-level redirect using prompt=none; on login_required it shows the normal sign-in.
- Logout ends the Keycloak session; the other app keeps its token on its own host and signs out at its next token renewal. Keep the access token short; use Keycloak front-channel logout if it is reliable across the two hosts.
- Opening an app without access shows an "access denied" page with a link to the app the user can use.
- UAT in TEST with SRS staff, fixes, then PROD; after one stable release remove the flag and the old nav code.

**Acceptance criteria**

- CATS -> SITE -> CATS in DEV, in new tabs and the same tab, never shows a login screen.
- After logout from either app, the other app needs a new sign-in at the latest when its access token expires.
- UAT sign-off from the PO; the header is in PROD for both apps; the old nav code is removed.

**Sub-tasks** (add by hand)

- Silent SSO across the two hosts (prompt=none): Top-level redirect; fall back to the normal sign-in on login_required.
- Logout across the two hosts: End-session, short access token lifetime, and a check of Keycloak front-channel logout.
- Access-denied page with a link to the other app
- UAT session in TEST and fixes: Flows: login, app switch between the two hosts, sections, Text/Map search, role-restricted items, multiple tabs, logout.
- PROD rollout with the flag on
- Remove the flag and SideBar / MobileNavMenu / SideNav.ts from both apps: After one stable release.
