# @bcgov/srs-platform-nav

The unified platform header for the SRS applications **CATS** and **SITE** (SRS-1828):

- a platform bar with the logo, the "Environmental Protection Platform" title, an app switcher (SITE | CATS) and a utilities slot;
- the current app's sections as top-level links, with a sub-navigation row for the active section (for example Search → Text | Map);
- a small-screen menu.

Every item is a real `<a href>`, so middle-click, "open in new tab" and deep links keep working.

## Install

The package is published to GitHub Packages ([ADR 0001](../../docs/adr/0001-package-home-and-registry.md)). Add this line to the app's `.npmrc`, and provide a token with `read:packages`:

```
@bcgov:registry=https://npm.pkg.github.com
```

```sh
npm install @bcgov/srs-platform-nav
```

Peer dependencies: `react` and `react-dom` ^18. The output is ES2019 ESM + CJS with no `import.meta`, so it works in both Vite (CATS) and CRA 5 (SITE).

## Use

Import the stylesheet once and render the header with the result of `resolvePlatformNav`:

```tsx
import '@bcgov/srs-platform-nav/style.css';
import { PlatformHeader, resolvePlatformNav, type RenderLink } from '@bcgov/srs-platform-nav';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import logo from '../../images/logos/logo-banner.png';

const renderLink: RenderLink = (item, { href, ...props }) => <Link to={item.href} {...props} />;

export function AppHeader() {
  const { user } = useAuth();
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

  return (
    <PlatformHeader
      currentApp="cats"
      apps={nav.apps}
      sections={nav.sections}
      userRoles={nav.userRoles}
      activePath={pathname}
      renderLink={renderLink}
      logoSrc={logo}
      utilities={<UserAccount />}
    />
  );
}
```

Pass `activePath` from the router (`useLocation().pathname`). The default, `window.location.pathname`, includes the router `basename` and won't match.

## API

### `resolvePlatformNav(input)`

| Input | |
|---|---|
| `currentApp` | `'cats'` or `'site'` |
| `tokenRoles` | the token's `profile.role` claim (array, string or missing) |
| `identityProvider` | `profile.identity_provider`; `bceid` marks a CATS external user |
| `urls` | `{ cats, site }` entry URLs from runtime config; never hard-coded |
| `roleConfig` | token role names from the app's env; blank values fall back to the defaults |

Returns `{ apps, sections, userRoles, primaryRole, hasAccess, access }`.

App access ([ADR 0003](../../docs/adr/0003-keycloak-and-app-access.md)): CATS needs the CATS internal role; SITE staff need the SITE internal or registrar role. The switcher lists only the staff apps the user can use, plus the current app. `hasAccess: false` means the user opened CATS without access, and the app should show an access-denied page (A8).

| Role (token default) | Sections |
|---|---|
| CATS internal (`cats-internal-user`) | Dashboard · All Applications · Manage (People) |
| + CATS manager (`VITE_CATS_CSSA_MANAGER_ROLE`, no default) | + Manage › Staff |
| SITE internal (`site-internal-user`) | Dashboard · Search (Text, Map) |
| SITE registrar (`site-site-registrar`) | Dashboard · Search (Text, Map) · SR Approvals |
| SITE client (`site-external-user`) | Dashboard · Search (Text, Map) · Folios · Site Details · Cart |
| SITE public (no role) | Search (Text, Map) |

SITE picks one primary role in this order: client > registrar > internal > public, as it does today.

### `<PlatformHeader>`

| Prop | |
|---|---|
| `currentApp` | the app the header is rendered in |
| `apps` | `AppLink[]`; with fewer than two, the app name replaces the switcher |
| `sections` | `NavItem[]`; items with `requiredRoles` are filtered by `userRoles` |
| `userRoles` | app-local roles (`internal`, `manager`, `sr`, …) |
| `activePath` | the router path, used to mark the active section and page |
| `renderLink` | renders in-app links (router `Link`); app switcher links are always plain `<a>` |
| `utilities` | right-hand slot: account menu, cart, help |
| `title`, `logoSrc`, `logoAlt`, `homeHref`, `className` | branding and layout |

`NavItem`: `{ id, label, href, children?, requiredRoles?, activeFor?, badge? }`. `activeFor` lists extra path prefixes (for example `/person` for People). `badge` renders after the label (for example a cart count).

Active state uses the longest prefix match on path segments. The current page gets `aria-current="page"`. A section whose sub-page is current gets `aria-current="true"`.

### Styling

Plain CSS with `srs-pnav__*` classes. Colours, spacing and type come from the `@bcgov/design-tokens` CSS variables when the app loads them, with the v3.2.0 values as fallbacks. Below 768 px the section rows collapse into the menu.

## Develop

```sh
npm run dev        # playground at http://localhost:5180 (roles, app and path toggles)
npm run lint
npm run typecheck
npm run build
npm test           # after build; includes the dist checks
```
