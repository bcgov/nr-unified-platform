# Phase B: shell + Module Federation architecture

Research notes and diagrams for Phase B of SRS-1828 ([IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), Option 3 in [ARCHITECTURE_OPTIONS.md](ARCHITECTURE_OPTIONS.md)). Phase A is paused. This is the target that the B4 spike must prove or reject; nothing here is decided yet.

## 1. Today and after Phase A

Each app is its own SPA on its own host, with its own Keycloak client, its own copy of the header (from `@bcgov/srs-platform-nav` after Phase A) and its own backend. Moving between apps is a full page load.

```mermaid
flowchart LR
  user([Staff browser])

  subgraph ocp_cats["OpenShift: CATS namespaces"]
    cats_fe["cats-frontend<br/>nginx + Vite SPA<br/>header from srs-platform-nav"]
    cats_api["CATS API<br/>NestJS GraphQL"]
  end

  subgraph ocp_site["OpenShift: SITE namespaces"]
    site_fe["SITE frontend<br/>nginx + CRA SPA<br/>header from srs-platform-nav"]
    site_api["SITE API<br/>NestJS GraphQL"]
  end

  kc[("Keycloak realm forms-flow-ai<br/>clients cats-web, site-web")]
  pkg[["@bcgov/srs-platform-nav<br/>GitHub Packages"]]

  user -->|"cats host"| cats_fe
  user -->|"site host"| site_fe
  cats_fe -->|"bearer token"| cats_api
  site_fe -->|"bearer token"| site_api
  cats_api -->|"site data"| site_api
  cats_fe -. "OIDC" .-> kc
  site_fe -. "OIDC" .-> kc
  pkg -. "npm dependency, bumped per app" .-> cats_fe
  pkg -. "npm dependency, bumped per app" .-> site_fe
```

## 2. Phase B target: runtime view

One host, one shell. The shell owns sign-in, the router, the page layout and all navigation, and loads CATS and SITE as federated remotes that provide **pages only**. Moving between apps stays inside one page: no reload, no second sign-in.

```mermaid
flowchart TB
  user([Staff browser])
  route{{"OpenShift Route epp.gov.bc.ca<br/>path-based"}}

  subgraph shell_ns["Platform namespace"]
    shell["srs-platform-shell<br/>nginx: index.html, config.js, shell bundle"]
  end

  subgraph cats_ns["CATS namespace"]
    cats_static["cats-frontend<br/>/cats/mf-manifest.json<br/>/cats/remoteEntry.js + chunks<br/>standalone index.html (fallback)"]
    cats_api["CATS API"]
  end

  subgraph site_ns["SITE namespace"]
    site_static["site-frontend<br/>/site/mf-manifest.json<br/>/site/remoteEntry.js + chunks<br/>standalone index.html (fallback)"]
    site_api["SITE API"]
  end

  kc[("Keycloak realm<br/>one shell client, or a shared SSO session")]

  user --> route
  route -->|"/ and every page"| shell
  route -->|"/cats/ assets"| cats_static
  route -->|"/site/ assets"| site_static
  shell -. "OIDC code flow + silent renew" .-> kc
  shell -->|"loadRemote cats/App"| cats_static
  shell -->|"loadRemote site/App"| site_static
  cats_static -. "runs in the page, token from host.auth" .-> cats_api
  site_static -. "runs in the page, token from host.auth" .-> site_api
```

## 3. Inside the page: module composition

The shell owns the router and renders `PlatformLayout` once; its `<Outlet/>` shows the current page. Each remote exposes **only its pages**, as route objects (`./routes`) that the shell mounts as children of `/cats` or `/site`. A remote ships no layout, header or navigation, so `@bcgov/srs-platform-nav` is bundled in the shell only and is not shared. The nav config (apps, links, roles) lives with the shell.

Sign-in also stays in the shell. Its `AuthProvider` (react-oidc-context) is the only OIDC client in the page. Remotes get the user, tokens and auth methods through the **host contract** (section 4): a plain object the shell passes to the remote's `createRoutes(host)`. No auth package and no OIDC library are needed in the remotes. The only shared singletons are React, React DOM and React Router, which the remote pages need to render inside the shell's tree. Each remote keeps its own Redux store and Apollo client, provided by a wrapper route around its pages.

```mermaid
flowchart TB
  subgraph shell["srs-platform-shell (host)"]
    direction TB
    mfrt["Module Federation runtime<br/>registerRemotes from config.js<br/>errorLoadRemote fallback plugin"]
    auth["AuthProvider, react-oidc-context<br/>the only OIDC client, shell only"]
    router["Router: /cats and /site<br/>children = remote page routes"]
    layout["PlatformLayout, srs-platform-nav bundled here only<br/>header, apps + links, Outlet"]
    boundary["Error boundary + Suspense<br/>app unavailable page"]
    nav[["nav config: resolvePlatformNav<br/>apps, links, roles"]]
    host[["host contract v1, plain object<br/>auth: getUser, getAccessToken,<br/>signIn, signOut, onChange<br/>config, basePath"]]
    mfrt --> auth --> router --> layout --> boundary
    nav -.-> layout
    auth -.-> host
  end

  shared[["Shared singletons<br/>react, react-dom, react-router-dom"]]

  cats["CATS remote, exposes ./routes<br/>createRoutes(host): pages only<br/>no layout, nav or OIDC client<br/>own Redux store and Apollo client"]
  site["SITE remote, exposes ./routes<br/>createRoutes(host): pages only<br/>no layout, nav or OIDC client<br/>own Redux store and Apollo client"]

  boundary -->|"Outlet for /site/*"| site
  boundary -->|"Outlet for /cats/*"| cats
  host -->|"createRoutes(host)"| site
  host -->|"createRoutes(host)"| cats
  mfrt -. "provides" .-> shared
  site -. "uses" .-> shared
  cats -. "uses" .-> shared
```

## 4. Host contract: auth and config without a package

The shell and each remote agree on a small, versioned TypeScript interface. The shell implements it with plain values and functions; the remote only receives it. Nothing is installed: the interface is documented in this repo and each remote keeps a copy of the types (or gets them through Module Federation's type hints). There is no runtime dependency to version, publish or share.

```ts
/** Contract v1: what the shell gives a remote. */
export interface PlatformHost {
  contractVersion: 1;
  /** Where the remote's routes are mounted, for example '/cats'. */
  basePath: string;
  /** The app's runtime settings from the shell's config.js (API URL, role names, …). */
  config: Readonly<Record<string, string>>;
  auth: {
    /** The current user, or null. Changes on sign-in, sign-out and renewal. */
    getUser(): PlatformUser | null;
    /** A valid access token for API calls. The shell renews it. */
    getAccessToken(): Promise<string | null>;
    signIn(options?: { returnTo?: string; idpHint?: 'idir' | 'bceid' | 'bcsc' }): Promise<void>;
    signOut(): Promise<void>;
    /** Called after any change to the user or token. Returns an unsubscribe function. */
    onChange(listener: () => void): () => void;
  };
}

export interface PlatformUser {
  id: string;
  name: string;
  email?: string;
  identityProvider?: string;
  /** The token's role claim, unmapped. Each app maps it to its own roles. */
  roles: string[];
}

/** What a remote exposes as './routes'. */
export const contractVersion = 1;
export function createRoutes(host: PlatformHost): RouteObject[];
```

How the remote uses it:
- **User and roles:** a small adapter inside the app wraps the pages in the app's own context, reading `host.auth.getUser()` with `useSyncExternalStore(host.auth.onChange, …)`. The app's existing role helpers (CATS `isUserOfType`, SITE `isUserOfType`) read from that context instead of OIDC storage.
- **API calls:** the Apollo auth link and REST helpers call `host.auth.getAccessToken()` per request.
- **Sign-in and sign-out:** pages that need them call `host.auth.signIn()` / `signOut()`; the shell does the redirects.
- **Standalone mode:** until B8, the app's own entry builds the same `PlatformHost` from its own `AuthProvider`, so the pages have one code path.
- **Versioning:** the shell checks the remote's `contractVersion` before mounting it and shows "app unavailable" on a mismatch. Within a version, changes are additive only.

## 5. Request flow: open a deep link, then switch apps

```mermaid
sequenceDiagram
  autonumber
  actor U as Staff user
  participant S as Shell
  participant K as Keycloak
  participant C as CATS remote assets
  participant SR as SITE remote assets
  participant API as SITE API

  U->>S: GET /site/review (deep link, new tab)
  S-->>U: index.html, config.js, shell bundle
  S->>K: OIDC sign-in, or silent renew from the SSO session
  K-->>S: tokens, roles for both apps
  S->>S: resolvePlatformNav: apps, links, access
  S->>SR: fetch /site/mf-manifest.json, remoteEntry, chunks
  SR-->>S: SITE remote module
  S->>S: check contractVersion, createRoutes(host), mount under /site
  S->>API: SITE page queries, token from host.auth.getAccessToken()
  API-->>S: data
  U->>S: click Manage (CATS link in the header)
  S->>C: fetch /cats/mf-manifest.json, remoteEntry, chunks (first time only)
  C-->>S: CATS remote module, createRoutes(host), mount under /cats
  Note over S,C: client-side navigation, no reload and no new sign-in
  alt CATS assets fail to load
    S-->>U: app unavailable page, link to standalone /cats/
  end
```

## 6. Build, promote and configure

CATS promotes images by retagging (`:dev` to `:test` to `:prod`) without rebuilding. Remote URLs therefore cannot be compiled into the shell. They come from each environment's `config.js` and are registered at startup with the Module Federation runtime (`registerRemotes`).

```mermaid
flowchart LR
  subgraph repos["GitHub repos"]
    r_plat["nr-unified-platform<br/>shell, nav and theme packages,<br/>host contract types"]
    r_cats["nr-epd-digital-services<br/>cats-frontend"]
    r_site["nr-site-registry<br/>frontend (Vite after B1)"]
  end

  gp[["GitHub Packages<br/>@bcgov/srs-platform-*"]]

  subgraph tools["OpenShift tools namespaces"]
    b_shell["build shell image"]
    b_cats["build cats-frontend image<br/>remote + standalone"]
    b_site["build site-frontend image<br/>remote + standalone"]
  end

  subgraph envs["dev, test, prod"]
    cfg["shell config.js per environment<br/>remote URLs, Keycloak settings,<br/>per-app config passed in host.config"]
    pods["shell, cats, site pods<br/>behind one Route"]
  end

  r_plat -->|"changesets release"| gp
  gp -->|"nav, theme"| b_shell
  gp -.->|"theme only, ADR 0005"| b_cats
  gp -.->|"theme only, ADR 0005"| b_site
  r_plat --> b_shell
  r_cats --> b_cats
  r_site --> b_site
  b_shell -->|"image :dev, retag to :test, :prod"| pods
  b_cats -->|"image :dev, retag"| pods
  b_site -->|"image :dev, retag"| pods
  cfg --> pods
```

## 7. Roadmap (B1 to B8)

```mermaid
flowchart LR
  B1["B1 SITE: CRA to Vite"] --> B2["B2 align the singletons<br/>react, react-dom, react-router-dom"]
  B2 --> B3["B3 host contract v1<br/>+ auth adapter in each app"]
  B3 --> B4{"B4 Module Federation spike<br/>go / no-go ADR"}
  B4 -->|"go"| B5["B5 shell app, deployed with placeholder remotes"]
  B4 -->|"no-go"| A_end["Phase A stays the end state<br/>B1 to B3 still pay off"]
  B5 --> B6["B6 CATS as a remote<br/>+ standalone build"]
  B5 --> B7["B7 SITE as a remote<br/>+ standalone build"]
  B6 --> B8["B8 switch traffic to the shell<br/>rollback path, then retire old routes"]
  B7 --> B8
```

## Research findings for the B4 spike

**Tooling.** `@module-federation/vite` is the Module Federation 2 plugin for Vite. Remotes are ESM (`type: "module"`); the plugin can emit `mf-manifest.json`, which lists a remote's exposes and shared versions. Shared packages are declared with `singleton: true` and a `requiredVersion`. The runtime API (`createInstance`, `registerRemotes`, `loadRemote`) loads remotes from URLs known only at runtime, and a runtime plugin's `errorLoadRemote` hook returns a fallback module when a remote fails, which is where the "app unavailable" page plugs in.

**Things the current code must change for B6 and B7.**

| Area | Today | Needed as a remote |
|---|---|---|
| Routing | Each app calls `createBrowserRouter` at module load (CATS `Routes.tsx`) | Expose page route objects only (`./routes`, lazy pages, paths relative to the app); the shell's router mounts them under `/cats` or `/site` and renders them in its `<Outlet/>` |
| Layout and navigation | Each app renders its header and side bar (`@bcgov/srs-platform-nav` after Phase A) | None in the remote: the shell renders the layout and builds all navigation from `resolvePlatformNav`. The remote drops its nav package dependency once its standalone build is retired (B8) |
| Auth | Each app has its own `AuthProvider`; CATS reads the user from `sessionStorage`, SITE from `localStorage` (`getUser`) | No OIDC client in the remote. Read the user and token through `host.auth` (section 4) via one adapter per app, never from storage keys tied to one client |
| Roles at module load | CATS decides `externalUser` when `Routes.tsx` loads | Decide inside components, after the shell has a user |
| Runtime config | CATS `window._env_`; SITE `REACT_APP_*` at build time | Read from `host.config`, which the shell fills from its `config.js` (B1 moves SITE off build-time vars) |
| Global CSS | Both apps load large global stylesheets, Bootstrap and fonts | Bootstrap, tokens and BC Sans once in the shell; app CSS scoped (CSS Modules, ADR 0005), or the two apps' global rules collide in one document |
| Redux, Apollo | One store and one client per app | Keep one per remote, created inside the remote; nothing global on `window` |

**Questions the spike must answer.**
1. **Token audience.** Does the CATS API accept a token issued to the shell's Keycloak client, and does the SITE API? If not, use one platform client that both APIs trust, or per-remote token exchange.
2. **Contract fit.** Can every CATS and SITE page work from `PlatformHost` alone? List anything else they read from OIDC or storage today (for example the ID token for logout hints).
3. **Version skew.** What happens when a remote is built against a newer shared singleton than the shell provides (`requiredVersion`, `strictVersion`)? Measure it with deliberate mismatches.
4. **Cold-load cost.** First paint of `/site/review` through the shell versus the standalone SITE app, and the extra bytes from the manifest, remote entry and shared chunks.
5. **CSS isolation.** How many visual regressions appear with both apps' global CSS in one document (a strong reason to do ADR 0005 first).
6. **Local development.** Can a developer run one remote against a deployed dev shell, and the shell against deployed dev remotes?
7. **Ownership.** Which team owns and runs the shell, its namespace and its on-call?

**Why B1 to B3 come first.** The plugin is built for Vite, so SITE has to leave CRA (B1). The remote pages render inside the shell's React tree, so React, React DOM and React Router must be one shared version (B2). And the shell can't own sign-in until both apps read the user and token through one adapter that the contract can feed (B3). All three are worth doing even if B4 ends in no-go.

## Sources
- [Module Federation for Vite: README and examples](https://github.com/module-federation/vite)
- [Module Federation runtime API: registerRemotes, loadRemote](https://module-federation.io/guide/runtime/runtime-api.html)
- [Module Federation runtime hooks: errorLoadRemote](https://module-federation.io/guide/runtime/runtime-hooks.html)
