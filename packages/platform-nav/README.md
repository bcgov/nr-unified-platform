# @bcgov/srs-platform-nav

The unified platform navigation for the SRS applications **CATS** and **SITE** (SRS-1828), built from the Figma "SRS Platform (New)" design ([ADR 0004](../../docs/adr/0004-nav-design.md)):

- a **top bar** with the logo, the "Environmental Protection Platform" title, a utilities slot and the user's avatar with a Log in / Log out menu;
- a **second row** with each SRS app followed by its own links, filtered by the user's roles and the same in every app: `Site Registry | SR Approvals | Applications | Manage | Billing | My Work`;
- a **program rail** on the left (SRS, …);
- a small-screen menu that holds all of it below 768 px.

Every item is a real `<a href>`, so middle-click, "open in new tab" and deep links keep working.

## Install

The package is published to GitHub Packages ([ADR 0001](../../docs/adr/0001-package-home-and-registry.md)). Route the `@bcgov` scope there with an `.npmrc` next to the app's `package.json`:

```ini
@bcgov:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

GitHub Packages needs a token even for public packages: locally, a personal access token (classic) with `read:packages` in `NODE_AUTH_TOKEN`; in GitHub Actions, `GITHUB_TOKEN` with `permissions: packages: read`; in image builds for OpenShift, a build secret mounted only for `npm ci` (see [ADR 0001, "Token in image builds"](../../docs/adr/0001-package-home-and-registry.md#token-in-image-builds)). Then:

```sh
npm install @bcgov/srs-platform-nav
```

The scope routing also sends the app's other `@bcgov` packages to GitHub. `@bcgov/design-tokens` 3.2.0 is not there, so pin it to the npmjs tarball until the app moves to 5.x:

```json
"@bcgov/design-tokens": "https://registry.npmjs.org/@bcgov/design-tokens/-/design-tokens-3.2.0.tgz"
```

> Not published yet: the first release goes out when the "Version packages" PR is merged.

Peer dependencies: `react` and `react-dom` ^18, and optionally `@bcgov/design-tokens` ^3.2.0 (both apps already have 3.2.0). Load the token CSS once, before the package's stylesheet:

```ts
import '@bcgov/bc-sans/css/BC_Sans.css';
import '@bcgov/design-tokens/css/variables.css';
import '@bcgov/srs-platform-nav/style.css';
```

The text uses the font family "BC Sans", as the tokens do. It comes from `@bcgov/bc-sans` 2.x (`css/BC_Sans.css`), which CATS already loads. SITE is on 1.0.1, which only names the family "BCSans", and does not load the font CSS for its pages, so SITE needs this import (and the 2.x upgrade) when it adopts the navigation (A6).

Without the tokens the stylesheet falls back to the 3.2.0 values, so it looks the same; with them, token updates flow into the navigation. The output is ES2019 ESM + CJS with no `import.meta`, so it works in both Vite (CATS) and CRA 5 (SITE).

## Use

Import the stylesheet once and wrap the app's routes in `PlatformLayout` (header, rail, skip link and `<main>`), fed by `resolvePlatformNav`. Use `PlatformHeader` on its own if the app keeps its own page frame. When `showPlatformNav` is false (SITE clients and the public in the proof of concept), keep rendering the app's existing header.

```tsx
import '@bcgov/srs-platform-nav/style.css';
import {
  PlatformLayout,
  UserMenu,
  resolvePlatformNav,
  type RenderLink,
} from '@bcgov/srs-platform-nav';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import logo from '../../images/logos/logo-banner.png';

const renderLink: RenderLink = (item, { href, ...props }) => <Link to={item.href} {...props} />;

export function AppFrame({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const { user } = auth;
  const { pathname } = useLocation();
  const env = (window as any)._env_ ?? {};

  const nav = resolvePlatformNav({
    currentApp: 'cats',
    tokenRoles: user?.profile.role,
    identityProvider: user?.profile.identity_provider as string | undefined,
    urls: { cats: env.VITE_CATS_URL, site: env.VITE_SITE_URL },
    roleConfig: {
      catsInternal: env.VITE_INTERNAL_USER_ROLE,
      catsManager: env.VITE_CATS_CSSA_MANAGER_ROLE,
    },
  });

  if (!nav.showPlatformNav) return <LegacyLayout>{children}</LegacyLayout>;

  return (
    <PlatformLayout
      currentApp="cats"
      apps={nav.apps}
      sections={nav.sections}
      userRoles={nav.userRoles}
      programs={nav.programs}
      currentProgram={nav.currentProgram}
      activePath={pathname}
      renderLink={renderLink}
      logoSrc={logo}
      utilities={<HelpButton />}
      account={
        <UserMenu
          user={
            auth.user
              ? { name: String(auth.user.profile.name), email: auth.user.profile.email }
              : null
          }
          onLogin={() => auth.signinRedirect()}
          onLogout={() => auth.signoutRedirect()}
        />
      }
    >
      {children}
    </PlatformLayout>
  );
}
```

Pass `activePath` from the router (`useLocation().pathname`). The default, `window.location.pathname`, includes the router `basename` and won't match.

## API

### `resolvePlatformNav(input)`

| Input              |                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `currentApp`       | `'cats'` or `'site'`                                                                                                                                                                                                                                                                  |
| `tokenRoles`       | the token's `profile.role` claim (array, string or missing)                                                                                                                                                                                                                           |
| `identityProvider` | `profile.identity_provider`; `bceid` marks a CATS external user                                                                                                                                                                                                                       |
| `urls`             | `{ cats, site, billing?, myWork? }` entry URLs from runtime config; never hard-coded. Billing and My Work are built-in placeholders: without a URL they are `notImplemented` (shown with link `#` unless the header's `showNotImplemented` is off); with one they show as normal apps |
| `appBaseUrls`      | `{ cats?, site? }` where each app's router paths start, for links to another app's pages (`https://epp.gov.bc.ca/site` + `/review`); defaults to the `urls` entry                                                                                                                     |
| `roleConfig`       | token role names from the app's env; blank values fall back to the defaults                                                                                                                                                                                                           |
| `additionalApps`   | more SRS apps, after the built-in ones; one with id `billing` or `my-work` replaces that placeholder                                                                                                                                                                                  |
| `appLabels`        | override the app labels (defaults: "Site Registry", "Applications", "Billing", "My Work")                                                                                                                                                                                             |
| `hidden`           | ids of apps and sections to leave out while they are not built, as an array or a comma-separated env string (`"billing,my-work"`); the current app is never left out                                                                                                                  |

Returns `{ apps, sections, userRoles, primaryRole, hasAccess, access, showPlatformNav }`. `sections` holds the links of **every** app the user can use, in app order (Site Registry, then Applications), each filtered by its own app's roles and tagged with `app`. Another app's links carry its full URL, so they show in the same place whichever app is current.

App access ([ADR 0003](../../docs/adr/0003-keycloak-and-app-access.md)): CATS needs the CATS internal role; SITE staff need the SITE internal or registrar role. The second row lists the staff apps the user can use, plus the current app, then `additionalApps`. `hasAccess: false` means the user opened CATS without access, and the app should show an access-denied page (A8). `showPlatformNav` is true only for staff of the current app.

Links per app, each shown right after its app's tab, in both apps, in the proof of concept ([ADR 0004](../../docs/adr/0004-nav-design.md)):

| Role (token default)                                          | Links                                                         | `showPlatformNav` |
| ------------------------------------------------------------- | ------------------------------------------------------------- | ----------------- |
| CATS internal (`cats-internal-user`), with or without manager | Manage → `/people` (also current on `/person/*` and `/staff`) | true              |
| SITE internal (`site-internal-user`)                          | none: the Site Registry tab is the Search home                | true              |
| SITE registrar (`site-site-registrar`)                        | SR Approvals → `/review`                                      | true              |
| SITE client (`site-external-user`)                            | none                                                          | false             |
| SITE public (no role)                                         | none                                                          | false             |

SITE picks one primary role in this order: client > registrar > internal > public, as it does today.

### `<PlatformLayout>` and `<PlatformHeader>`

`PlatformLayout` takes every `PlatformHeader` prop plus `children` (the page) and `mainId` (skip-link target, default `main-content`).

| Prop                                                   |                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `currentApp`                                           | the app the header is rendered in                                                                                                                                                                                                                                                                                                                                                                                      |
| `apps`                                                 | `AppLink[]` for the second row; the current app is underlined (`aria-current="true"`)                                                                                                                                                                                                                                                                                                                                  |
| `sections`                                             | `NavItem[]`, the apps' links. Each is shown right after its own app's tab, with a divider between every item in the row (in the menu, indented under it), as a list nested in that app's list item; links of an app not in `apps` are left out. The current app's links (no `app`, or `app === currentApp`) go through `renderLink`, can be current, and are filtered by `userRoles`; other apps' links are plain `<a href>` and are shown as given |
| `userRoles`                                            | app-local roles (`internal`, `manager`, `sr`, …)                                                                                                                                                                                                                                                                                                                                                                       |
| `programs`, `currentProgram`                           | `ProgramLink[]` for the rail (`{ id, label, href, iconSrc?, icon?, disabled? }`); hidden with fewer than two. `resolvePlatformNav` returns them as `programs` and `currentProgram`: SRS (SITE and CATS are both part of it), linking to the current app, then IPM, ORI and HAZ, disabled (muted, not links) until they exist                                                                                                                                                                                                                                                                                                                      |
| `activePath`                                           | the router path, used to mark the current page                                                                                                                                                                                                                                                                                                                                                                         |
| `renderLink`                                           | renders in-app links (router `Link`); app and program links are always plain `<a>`                                                                                                                                                                                                                                                                                                                                     |
| `utilities`                                            | the design's icon buttons (search, reports, settings, help, app menu); below 768 px they move into the menu                                                                                                                                                                                                                                                                                                            |
| `account`                                              | right of the utilities, usually `<UserMenu>`; below 768 px it moves to the end of the menu                                                                                                                                                                                                                                                                                                                             |
| `showNotImplemented`                                   | show apps and links marked `notImplemented`; default `true`. Set it to `false` (for example from an env flag) to hide them                                                                                                                                                                                                                                                                                             |
| `title`, `logoSrc`, `logoAlt`, `homeHref`, `className` | branding                                                                                                                                                                                                                                                                                                                                                                                                               |

`NavItem`: `{ id, label, href, app?, icon?, children?, requiredRoles?, activeFor?, badge?, hidden?, notImplemented? }`. `AppLink`: `{ id, label, href, hidden?, notImplemented? }`.

- `notImplemented: true` marks an app or link that is not built yet. It is shown by default, as in the design; set the header's `showNotImplemented={false}` (for example from an env flag in production) to hide it.
- `hidden: true` always leaves an app or link out. The current app is always shown.
- `activeFor` lists extra path prefixes that count as this link's pages (for example `/person` and `/staff` for Manage). `children` are only used to filter by role and to find the current page; they are not shown.
- `icon` is shown only in the small-screen menu. `badge` is shown after the label and read as part of the link name.

The current page is found by the longest prefix match on path segments, and gets `aria-current="page"`.

`ProgramRail` is exported too, for apps that build their own frame.

### `<UserMenu>`

The user's avatar with a Log in / Log out menu, for the `account` slot.

| Prop                        |                                                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `user`                      | `{ name, email?, avatarSrc? }`, or nothing when logged out. Shows the photo, else initials ("Doe, Jane ENV:EX" → JD), else a person icon |
| `onLogin`, `onLogout`       | start the login or logout, for example `auth.signinRedirect()`                                                                           |
| `loginLabel`, `logoutLabel` | default "Log in" and "Log out"                                                                                                           |

It is a disclosure button (`aria-expanded`), not an ARIA menu. The panel shows the name and email, then the action. Escape (focus goes back to the avatar) or a click outside closes it.

In the small-screen menu the same items are shown inline at the end, as an "Account" group: avatar, name and email, then Log in or Log out. The action also closes the menu.

### Styling

Plain CSS with `srs-pnav*` classes, laid out to the Figma measurements: 54 px top bar, 40 px second row, 60 px rail, full width with side padding as wide as the rail, 60 px (24 px below 1024 px; set `--srs-pnav-content-width`, for example to the Figma 1116 px, to centre the content instead). Colours and type come from the `@bcgov/design-tokens` CSS variables when the app loads them, with the v3.2.0 values as fallbacks. Layout sizes are custom properties (`--srs-pnav-content-width`, `--srs-pnav-gutter`, …) that an app can override. Below 768 px the second row, the rail, the utilities and the account move into the menu. `PlatformIcon` provides 20 px line icons (search, chart, settings, info, grid, home, map, people, …) for the utilities.

## Develop

```sh
npm run dev        # playground at http://localhost:5180 (roles, app and path toggles)
npm run lint
npm run typecheck
npm run build
npm test           # after build; includes the dist checks
```
