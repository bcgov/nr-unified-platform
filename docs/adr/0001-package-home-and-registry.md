# 0001. Package home and registry

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0

## Context
CATS (`nr-epd-digital-services/cats-frontend`, Vite 6) and SITE (`nr-site-registry/frontend`, CRA 5) each own a copy of the navigation code (`SideBar`, `MobileNavMenu`, `SideNav.ts`). The unified header has to be one implementation that both apps consume. Neither app repo is a natural owner of shared code.

## Decision
- Create `bcgov/nr-unified-platform` as the home of shared platform code. It starts as an npm-workspaces monorepo with `packages/platform-nav`.
- Publish the package as `@bcgov/srs-platform-nav` to **GitHub Packages** (`https://npm.pkg.github.com`).
- Version it with **Changesets**. Merges to `main` open a "version packages" PR; merging that PR publishes.
- Build output is ES2019, ESM + CJS, with type declarations and one CSS file. It never uses `import.meta` at runtime, so CRA 5 (webpack 5 + Babel) can consume it.
- Peer dependencies only: `react` and `react-dom` ^18, and `@bcgov/design-tokens` ^3.2.0 as an optional peer. The CSS reads the token custom properties, with the 3.2.0 values as fallbacks, so the package does not force a token version on the apps. A test checks that every variable exists in the token package and that each fallback equals the token value.

## Consequences
- Both apps add an `.npmrc` line for the `@bcgov` scope and need a token with `read:packages` in CI and in their Docker builds.
- **Conflict found:** npm routes a whole scope to one registry. Both apps already install `@bcgov/design-tokens` and `@bcgov/bc-sans` from npmjs.org, so `@bcgov:registry=https://npm.pkg.github.com` would send those installs to GitHub Packages too. GitHub Packages only accepts the owner's scope (`@bcgov` for this repo), so a different scope is not an option. Unless GitHub Packages serves those public packages as well (not verified), publishing to npmjs.com avoids the conflict. This repo itself no longer routes the scope: it installs from npmjs.org and publishes through `publishConfig.registry` with only an auth token.
- Changes to the nav ship as versioned releases. An app picks up a change only when it bumps the dependency, which keeps rollouts independent but means two PRs per nav change.
- Later packages (for example `@bcgov/srs-platform-auth`, B3) can live in the same repo.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Does the bcgov org allow publishing to GitHub Packages, or must we use npmjs.com (`@bcgov` scope)? Note the scope conflict under Consequences: npmjs.com is the simpler choice for the apps. | Platform team / bcgov org admins | |
| Which token do the CATS and SITE GitHub workflows and OpenShift builds use to read the package? | Dev leads (CATS, SITE) | |
| Who are the CODEOWNERS for this repo? | PO / dev leads | `@bcgov/epd-team-ada` |
| Do we want Storybook published (e.g. GitHub Pages) for design review? | PO / designer | |
