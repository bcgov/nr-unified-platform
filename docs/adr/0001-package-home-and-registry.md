# 0001. Package home and registry

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0, SRS-1851 / A1

## Context
CATS (`nr-epd-digital-services/cats-frontend`, Vite 6) and SITE (`nr-site-registry/frontend`, CRA 5) each own a copy of the navigation code (`SideBar`, `MobileNavMenu`, `SideNav.ts`). The unified header has to be one implementation that both apps consume. Neither app repo is a natural owner of shared code.

## Decision
- Create `bcgov/nr-unified-platform` as the home of shared platform code. It starts as an npm-workspaces monorepo with `packages/platform-nav`.
- Publish the package as `@bcgov/srs-platform-nav` to **GitHub Packages** (`npm.pkg.github.com`), from this repo, following the bcgov direction to publish there rather than to npmjs.com (team decision, 2026-12-23). The package is public, like the repo.
- Version it with **Changesets**. Merges to `main` open a "version packages" PR; merging that PR publishes.
- Build output is ES2019, ESM + CJS, with type declarations and one CSS file. It never uses `import.meta` at runtime, so CRA 5 (webpack 5 + Babel) can consume it.
- Peer dependencies only: `react` and `react-dom` ^18, and `@bcgov/design-tokens` ^3.2.0 as an optional peer. The CSS reads the token custom properties, with the 3.2.0 values as fallbacks, so the package does not force a token version on the apps. A test checks that every variable exists in the token package and that each fallback equals the token value.

## Registry check (2026-12-23)
- GitHub Packages is used in the bcgov org: it holds 15 npm packages, including NR ones (`pit-common-core-lib` from `bcgov/nr-brmb-pit-common`) and the design system's `design-tokens` 5.x and `bc-sans`.
- npmjs.com still holds most `@bcgov` packages (35), and the design system publishes to both: `@bcgov/design-tokens` 5.1.0 (2026-12-10) and `@bcgov/design-system-react-components` 0.9.1 (2026-12-15) are on npmjs.com too.
- npm sends a whole scope to one registry. Both apps install `@bcgov/design-tokens` 3.2.0 and `@bcgov/bc-sans` from npmjs.org, so an app that routes `@bcgov` to GitHub Packages installs those from GitHub too.
  - `bc-sans`: every version (1.0.0 to 2.1.2) is on GitHub Packages, copied there in one batch.
  - `design-tokens`: GitHub Packages has only 5.0.0 and later (plus pre-releases). **3.2.0, which both apps and this package use, is not there**, so those installs would fail.
- GitHub Packages only accepts the owner's scope (`@bcgov` for bcgov repos), so publishing under another scope is not an option.

## Consequences
- **Publishing** needs nothing beyond this repo: the release workflow publishes with its own `GITHUB_TOKEN` (`packages: write`) through `publishConfig.registry`. No npm organisation account is involved.
- **Every app routes the whole `@bcgov` scope to GitHub Packages**, with an `.npmrc` next to its `package.json`:

  ```ini
  @bcgov:registry=https://npm.pkg.github.com
  //npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
  ```

- **Installing needs a token, even for a public package** (GitHub Packages' npm registry has no anonymous installs):
  - developers: a personal access token (classic) with `read:packages`, exported as `NODE_AUTH_TOKEN`;
  - GitHub Actions in CATS and SITE: the workflow's `GITHUB_TOKEN` with `permissions: packages: read`; if that is refused, grant the repo read access in the package's settings ("Manage Actions access");
  - image builds for OpenShift: a build secret mounted only for the `npm ci` step (see "Token in image builds" below), never baked into an image layer or committed.
- **The apps' other `@bcgov` packages then come from GitHub too.**
  - `@bcgov/bc-sans`: every version is there; nothing to do.
  - `@bcgov/design-tokens` 3.2.0 is **not** there. Until the apps move to 5.x, pin it to the npmjs tarball, which bypasses the scope routing:
    `"@bcgov/design-tokens": "https://registry.npmjs.org/@bcgov/design-tokens/-/design-tokens-3.2.0.tgz"`. It still satisfies this package's `^3.2.0` peer range.
  - Check each app's lockfile for other `@bcgov` packages before switching.
- The package is public, like the repo, and holds no secrets or internal URLs: app URLs and role names come from each app's config.
- This repo installs everything from npmjs.org (it has no `.npmrc`), because its own dev dependencies include `@bcgov/design-tokens` 3.2.0; only publishing goes to GitHub.
- Changes to the nav ship as versioned releases. An app picks up a change only when it bumps the dependency, which keeps rollouts independent but means two PRs per nav change.
- Later packages (for example `@bcgov/srs-platform-theme`, ADR 0005) and the Phase B shell can live in the same repo.

## Package visibility
- The package is **public**. `publishConfig.access` in `packages/platform-nav/package.json` and `access` in `.changeset/config.json` both say `"public"`.
- GitHub Packages does not take visibility from npm's `access` setting: a new package starts **private**, whatever the repo's visibility, and only inherits the repo's access permissions (through the `repository` field). So after the first publish (0.1.0), an org owner or package admin sets it once: package settings → Danger Zone → Change visibility → Public.
- That change is one-way: GitHub does not let a public package become private again. Nothing in the package needs to stay private (see above).
- Public does not mean anonymous: installs still need a token (above). Public does mean any token with `read:packages` works, so CATS, SITE and later apps need no per-repo grant beyond the "Manage Actions access" fallback for `GITHUB_TOKEN`.

## Token in image builds
CATS and SITE build their images in GitHub Actions and push them to GHCR, from where OpenShift deploys them; neither uses an OpenShift `BuildConfig`. The build reads GitHub Packages with the workflow's own `GITHUB_TOKEN` (`permissions: packages: read`; the CATS build job already has `packages: write`), so no long-lived token is needed. The token reaches the build as a **BuildKit secret mount**, which exists only while one `RUN` step runs:

- not as a `build-arg` or `ENV`: both are stored in the image metadata and history;
- not as a copied `.npmrc` holding the token: it would stay in a layer. The committed `.npmrc` holds only the `${NODE_AUTH_TOKEN}` placeholder (above), so copying it is safe.

Dockerfile (build stage):

```dockerfile
# syntax=docker/dockerfile:1
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=secret,id=node_auth_token \
    NODE_AUTH_TOKEN="$(cat /run/secrets/node_auth_token)" npm ci --silent
```

Workflow:

- CATS (`.github/workflows/cats-pr-open.yml`, `bcgov-nr/action-builder-ghcr`): its `secrets` input arrived in 4.1.0, so upgrade from v2.2.0, then add
  ```yaml
  secrets: |
    node_auth_token=${{ secrets.GITHUB_TOKEN }}
  ```
  with `permissions: packages: read` on the job (the `builds` job already has `packages: write`, which covers it). The frontend image that will install this package is built here, for `cats-frontend`; `_build.yml` builds only the backend images.
- SITE (`bcgov-nr/action-builder-ghcr`): its `secrets` input arrived in 4.1.0, so upgrade from v2.2.0 to 4.1.0 or later, then add
  ```yaml
  secrets: |
    node_auth_token=${{ secrets.GITHUB_TOKEN }}
  ```
  with `permissions: packages: read` on the job.

`bcgov-nr/action-builder-ghcr` and `bcgov/action-builder-ghcr` carry the same tags; pin a current 4.x release when the apps upgrade.

If a build ever moves into OpenShift (`BuildConfig`, Docker strategy), mount an OpenShift `Secret` into the build with `dockerStrategy.volumes` (build volumes). Point the volume at a path such as `/run/secrets/node_auth_token`, then read that file in the `npm ci` step:

```dockerfile
RUN NODE_AUTH_TOKEN="$(cat /run/secrets/node_auth_token)" npm ci --silent
```

Do not reuse `RUN --mount=type=secret` here: that is a BuildKit mount, and OpenShift `dockerStrategy` builds with Buildah. Do not put the token in `dockerStrategy.env`, `buildArgs` or a source secret copied into the context, because each of those can end up in the image.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Does the bcgov org allow publishing to GitHub Packages, or must we use npmjs.com (`@bcgov` scope)? | Platform team / bcgov org admins | GitHub Packages, the bcgov direction (team, 2026-12-23). |
| `@bcgov/design-tokens` is at 5.1.0; the apps and this package use 3.2.0, which is not on GitHub Packages. When do the apps move to 5.x (ending the tarball pin), and does the navigation follow? | Dev leads / designer | |
| Which token do the CATS and SITE OpenShift builds use to read GitHub Packages, and where is it stored? | Dev leads (CATS, SITE) / platform team | Images are built in GitHub Actions: the workflow's `GITHUB_TOKEN`, passed as a BuildKit secret mount; nothing stored ("Token in image builds"). |
| Is there a shared bcgov read token or bot account for GitHub Packages, or does each team create its own? | Platform team | |
| Who are the CODEOWNERS for this repo? | PO / dev leads | `@bcgov/epd-team-ada` |
| Do we want Storybook published (e.g. GitHub Pages) for design review? | PO / designer | |
