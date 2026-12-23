# 0001. Package home and registry

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0

## Context
CATS (`nr-epd-digital-services/cats-frontend`, Vite 6) and SITE (`nr-site-registry/frontend`, CRA 5) each own a copy of the navigation code (`SideBar`, `MobileNavMenu`, `SideNav.ts`). The unified header has to be one implementation that both apps consume. Neither app repo is a natural owner of shared code.

## Decision
- Create `bcgov/nr-unified-platform` as the home of shared platform code. It starts as an npm-workspaces monorepo with `packages/platform-nav`.
- Publish the package as `@bcgov/srs-platform-nav` to **npmjs.com**, as a public package under the bcgov npm organisation. (First proposed: GitHub Packages. Changed after the registry check below.)
- Version it with **Changesets**. Merges to `main` open a "version packages" PR; merging that PR publishes.
- Build output is ES2019, ESM + CJS, with type declarations and one CSS file. It never uses `import.meta` at runtime, so CRA 5 (webpack 5 + Babel) can consume it.
- Peer dependencies only: `react` and `react-dom` ^18, and `@bcgov/design-tokens` ^3.2.0 as an optional peer. The CSS reads the token custom properties, with the 3.2.0 values as fallbacks, so the package does not force a token version on the apps. A test checks that every variable exists in the token package and that each fallback equals the token value.

## Registry check (2026-12-23)
- GitHub Packages is allowed in the bcgov org: it holds 15 npm packages, including NR ones (`pit-common-core-lib` from `bcgov/nr-brmb-pit-common`).
- npmjs.com is the main bcgov registry: 35 public `@bcgov` packages, published through the bcgov npm organisation, including NR packages (`@bcgov/nr-ngx-component-lib`) and the design system's own packages.
- npm sends a whole scope to one registry. Both apps install `@bcgov/design-tokens` 3.2.0 and `@bcgov/bc-sans` from npmjs.org, so an app that routes `@bcgov` to GitHub Packages installs those from GitHub too.
  - `bc-sans`: every version (1.0.0 to 2.1.2) is on GitHub Packages, copied there in one batch.
  - `design-tokens`: GitHub Packages has only 5.0.0 and later (plus pre-releases). **3.2.0, which both apps and this package use, is not there**, so those installs would fail.
- GitHub Packages only accepts the owner's scope (`@bcgov` for bcgov repos), so publishing under another scope is not an option.

## Consequences
- Apps install the package like any other npm dependency: no `.npmrc` change and no read token in CI, Docker or OpenShift builds.
- Publishing needs an npm account (or automation token) with publish rights in the bcgov npm organisation, stored as an `NPM_TOKEN` secret in this repo. `publishConfig` becomes `{ "access": "public" }` and the release workflow publishes to npmjs.com. (Today `publishConfig` and the workflow still point at GitHub Packages; switch them once access is granted.)
- The package is public. The repo is public too, and the package holds no secrets or internal URLs: app URLs and role names come from each app's config.
- This repo installs everything from npmjs.org; it does not route the `@bcgov` scope.
- Changes to the nav ship as versioned releases. An app picks up a change only when it bumps the dependency, which keeps rollouts independent but means two PRs per nav change.
- Later packages (for example `@bcgov/srs-platform-auth`, B3) can live in the same repo.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Does the bcgov org allow publishing to GitHub Packages, or must we use npmjs.com (`@bcgov` scope)? | Platform team / bcgov org admins | Both are allowed. npmjs.com chosen: see Registry check. |
| Who adds our npm account (or an automation token) to the bcgov npm organisation with publish rights for `@bcgov/srs-platform-nav`? | bcgov npm org owners (ask the NR team publishing `@bcgov/nr-ngx-component-lib`) | |
| `@bcgov/design-tokens` is at 5.1.0; the apps and this package use 3.2.0. When do the apps move to 5.x, and does the navigation follow? | Dev leads / designer | |
| Which token do the CATS and SITE GitHub workflows and OpenShift builds use to read the package? | Dev leads (CATS, SITE) | None needed with npmjs.com (public package). |
| Who are the CODEOWNERS for this repo? | PO / dev leads | `@bcgov/epd-team-ada` |
| Do we want Storybook published (e.g. GitHub Pages) for design review? | PO / designer | |
