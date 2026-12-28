# Phase A architecture: shared nav package

Phase A replaces the side navigation in CATS and SITE with one platform header from the shared package `@bcgov/srs-platform-nav`. Each app keeps its own SPA, host, deployment, Keycloak client and backend; switching apps uses the shared Keycloak session, so there is no second login. URLs don't change in Phase A: serving both apps from one domain (`epp.gov.bc.ca`, formerly A7) comes with the shell in Phase B.

Plan: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) (A0–A9). Jira: [jira/PHASE_A_TASKS.md](jira/PHASE_A_TASKS.md). Decisions: [ADR 0001](adr/0001-package-home-and-registry.md) (registry), [ADR 0002](adr/0002-target-urls-and-routing.md) (URLs), [ADR 0003](adr/0003-keycloak-and-app-access.md) (Keycloak and app access), [ADR 0004](adr/0004-nav-design.md) (nav design), [ADR 0005](adr/0005-styling-strategy.md) (styling). Next step: [PHASE_B_ARCHITECTURE.md](PHASE_B_ARCHITECTURE.md).

PNG exports for Jira: [diagrams/phase-a/](diagrams/phase-a/).

## 1. Before and after Phase A

Today each app has its own side navigation, written separately. After Phase A both render the same header from one package, behind a feature flag. The other app's links are plain full-URL links, so moving between apps is a full page load.

```mermaid
flowchart LR
  subgraph before["Before"]
    direction TB
    b_cats["CATS<br/>SideBar + MobileNavMenu"]
    b_site["SITE<br/>SideBar + MobileNavMenu"]
    b_note["two navigation codebases<br/>no link between the apps"]
    b_cats ~~~ b_site ~~~ b_note
  end

  subgraph after["After Phase A"]
    direction TB
    pkg[["@bcgov/srs-platform-nav<br/>one header, one nav config"]]
    a_cats["CATS<br/>PlatformLayout when VITE_PLATFORM_NAV"]
    a_site["SITE staff<br/>PlatformLayout when REACT_APP_PLATFORM_NAV"]
    a_pub["SITE clients and public<br/>current header, unchanged"]
    pkg --> a_cats
    pkg --> a_site
    a_cats <-->|"full page load, plain href"| a_site
  end

  before ==>|"A1–A6"| after
```

## 2. Package composition

The app feeds the package its token roles, URLs from runtime config, role names and a `renderLink` for its router. `resolvePlatformNav` applies the app access rule (ADR 0003) and returns what the header shows. Only the current app's links go through `renderLink`; links to the other app are plain `<a href>` with the full URL.

```mermaid
flowchart LR
  subgraph app["Host app: CATS or SITE"]
    direction TB
    auth["AuthProvider<br/>token roles, identity provider, user"]
    cfg["runtime config<br/>app URLs, role names, flag"]
    router["React Router<br/>Link as renderLink"]
  end

  subgraph pkg["@bcgov/srs-platform-nav"]
    direction TB
    data["nav config data<br/>CATS_SECTIONS, SITE_SECTIONS, role defaults"]
    resolve["resolvePlatformNav<br/>app access rule, role filter"]
    result["ResolvedPlatformNav<br/>apps, sections, userRoles, hasAccess"]
    layout["PlatformLayout<br/>PlatformHeader + main"]
    parts["ProgramRail · AppNav · UserMenu · MobileMenu<br/>PlatformHeader.css: BEM srs-pnav, design-tokens 3.2.0"]
    data --> resolve --> result --> layout --> parts
  end

  own(["own app page<br/>router navigation"])
  other(["other app<br/>full URL, page load"])

  auth --> resolve
  cfg --> resolve
  router -->|"renderLink"| layout
  parts -->|"own app links"| own
  parts -->|"other app: plain href"| other
```

## 3. Feature flag in each app

The flag is read at runtime in CATS (`config.js`) and at build time in SITE until SITE moves to Vite (B1). With the flag off nothing changes. SITE clients and the public keep today's header either way.

```mermaid
flowchart TB
  start(["App start"]) --> flag{"platform nav flag on?"}
  flag -->|"no"| old["current layout<br/>SideBar + MobileNavMenu"]
  flag -->|"yes"| who{"signed-in staff?"}
  who -->|"SITE client or public"| old_site["SITE current header<br/>Folios, Site Details, Cart"]
  who -->|"staff"| access{"hasAccess<br/>for this app?"}
  access -->|"yes"| new["PlatformLayout<br/>full-width pages"]
  access -->|"no"| denied["access denied page<br/>link to the app the user can use (A8)"]
```

## 4. Hosts and sign-in (A8)

Both apps stay on their current hosts. They use clients in one Keycloak realm, and the SSO session cookie lives on the Keycloak host, so it carries across both apps' hosts. Each host keeps its own token storage (CATS `sessionStorage`, SITE `localStorage`).

```mermaid
flowchart TB
  user([Staff browser])

  subgraph cats_ns["CATS namespace, current CATS host"]
    cats_fe["cats-frontend<br/>header from srs-platform-nav<br/>token in sessionStorage"]
    cats_api["CATS API"]
  end

  subgraph site_ns["SITE namespace, current SITE host"]
    site_fe["site-frontend<br/>header from srs-platform-nav<br/>token in localStorage"]
    site_api["SITE API"]
  end

  kc[("Keycloak realm<br/>clients cats-web, site-web<br/>SSO session cookie on the Keycloak host")]
  later(["Phase B: one domain epp.gov.bc.ca<br/>through the shell"])

  user -->|"CATS host"| cats_fe
  user -->|"SITE host"| site_fe
  cats_fe <-->|"header links, full URL"| site_fe
  cats_fe -->|"bearer token"| cats_api
  site_fe -->|"bearer token"| site_api
  cats_fe -. "OIDC" .-> kc
  site_fe -. "OIDC, prompt=none" .-> kc
  site_fe ~~~ later
```

## 5. Switching apps with single sign-on (A8)

```mermaid
sequenceDiagram
  autonumber
  actor U as Staff user
  participant C as CATS host
  participant S as SITE host
  participant K as Keycloak

  U->>C: click "Site Registry" in the header
  C->>S: full page load, full URL from config
  S->>K: top-level redirect, prompt=none
  alt SSO session exists
    K-->>S: code, no login screen
  else login_required
    K-->>U: normal sign-in
  end
  S->>S: resolvePlatformNav(token roles)
  alt user can use SITE
    S-->>U: SITE page with the same header
  else no SITE access
    S-->>U: access denied, link back to CATS
  end
  U->>S: sign out
  S->>K: end-session, SSO session ends
  Note over C: CATS still holds its token on its host
  C->>K: next silent token renewal
  K-->>C: fails, no session
  C-->>U: signed out of CATS too
```

Logout reaches the other app at its next token renewal, so keep the access token lifetime short. Keycloak front-channel logout can make it immediate if it proves reliable across the two hosts (A8).

## 6. Build, publish and consume

The package is versioned with Changesets and published to GitHub Packages (ADR 0001). Each app installs it like any npm dependency and bumps it on its own schedule. Images are promoted DEV → TEST → PROD by retagging; the flag and URLs come from each environment's config.

```mermaid
flowchart LR
  subgraph platform["bcgov/nr-unified-platform"]
    cs["changeset in the PR"]
    vp["Version Packages PR"]
    pub["publish workflow"]
    cs --> vp --> pub
  end

  gp[["GitHub Packages<br/>@bcgov/srs-platform-nav"]]
  npm[["npmjs<br/>@bcgov/design-tokens 3.2.0<br/>pinned tarball"]]
  pub --> gp

  subgraph apps["CATS and SITE repos"]
    npmrc[".npmrc: @bcgov to npm.pkg.github.com<br/>NODE_AUTH_TOKEN"]
    ci["GitHub Actions<br/>GITHUB_TOKEN, packages: read"]
    ocp["OpenShift build<br/>token as a build secret"]
    img["app image"]
    npmrc --> ci --> img
    npmrc --> ocp --> img
  end

  gp -->|"npm ci"| npmrc
  npm -->|"npm ci"| npmrc

  subgraph envs["Environments"]
    dev["DEV"] -->|"retag"| test["TEST"] -->|"retag"| prod["PROD"]
  end

  img --> dev
  conf["config per environment<br/>flag, app URLs, role names"] -.-> envs
```

Developers install with a personal access token (`read:packages`). Tokens are never committed or baked into an image.

## 7. Roadmap and Jira

```mermaid
flowchart LR
  s1847["SRS-1847<br/>A0–A3 build the package<br/>done"]
  pub["Publish 0.1.0<br/>GitHub Packages"]
  s1848["SRS-1848<br/>A5 CATS, A6 SITE<br/>header behind a flag"]
  a4["A4 SITE Text | Map<br/>after the design question"]
  s1849["SRS-1849<br/>A8 SSO and logout,<br/>A9 UAT, rollout, remove old nav"]
  phaseb(["Phase B epic<br/>shell, one domain (was A7)"])

  s1847 --> pub --> s1848 --> s1849
  s1847 -.-> a4 -.-> s1849
  s1848 --> phaseb
```
