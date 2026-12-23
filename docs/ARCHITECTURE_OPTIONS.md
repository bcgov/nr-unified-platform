# SRS-1828: Architecture options for unified CATS and SITE navigation

## Context
SRS-1828 asks for one consistent top navigation across CATS and SITE. It needs to switch between the two apps, show each user only what their role allows, and support deep links and multiple browser tabs. The question here is how the two frontends should be structured to deliver that.

**Current state (checked in the code):**
| | CATS (`nr-epd-digital-services/cats-frontend`) | SITE (`nr-site-registry/frontend`) |
|---|---|---|
| React / Router / Redux | 18.2 / 6.4 / RTK 1.8 | 18.2 / 6.4 / RTK 1.8 |
| Build | **Vite 6** | **CRA (react-scripts 5)**, deprecated |
| Auth | react-oidc-context **3.2** | react-oidc-context **2.3** |
| Tokens | @bcgov/design-tokens 3.2.0 | same |
| Nav | `SideBar.tsx` + `dto/SideNav.ts` (role lists) | near-identical copy |
| Repo | Separate repo with backend, charts, openshift, etc. | Separate repo with backend, etl, ltsa, charts, etc. |

The two frontends are already very close, and the nav code is copy-pasted between them. The real blockers are SITE's CRA build and the mismatched OIDC versions.

## Five options

### 1. Shared nav package (`@srs/platform-nav`). Recommended
Publish a small React package with `PlatformHeader` (top bar, app switcher, section tabs, role filter). Its config is the existing `SideNav` role lists, lifted into the package. Each app imports it. Links to the other app are plain absolute `<a href>`; links inside an app use the Router's `<Link>`.
- **Pros:** Least disruption. Repos, pipelines and deploys stay as they are. Native new-tab and deep-link behaviour come free. The work fits one story.
- **Cons:** Each app must bump the version to pick up nav changes. Moving between apps is a full page load.
- **Effort:** Low.

### 2. Monorepo (Nx / Turborepo / npm workspaces)
Use `apps/cats`, `apps/site`, `packages/{nav,ui,auth,tokens}`. The two apps still deploy separately. Option: move only the frontends into the monorepo and leave the backends where they are.
- **Pros:** One version of the shared code, atomic changes, shared lint, test and CI. It also forces SITE onto Vite and aligns dependencies.
- **Cons:** Merging repo history, CI and Helm charts is a big lift. It needs agreement from both teams and BC Gov GitHub governance. Out of proportion for a nav story on its own.
- **Effort:** High.

### 3. Shell + Module Federation micro-frontends
A host "SRS Platform" shell owns the header, auth, the user's roles and top-level routing. CATS and SITE are federated remotes that expose their route trees, with react, react-router, redux and oidc shared as singletons.
- **Pros:** Truly seamless switching without a reload, a single sign-in and session, and one place for the header.
- **Cons:** SITE must leave CRA first (Vite plus `@module-federation/vite`). The OIDC 2.3 → 3.2 and Redux store setups need aligning. Version skew between remotes can break the app at runtime. There is a new shell app to deploy and run.
- **Effort:** High. This is the long-term target if more SRS apps join the platform.

### 4. Runtime-loaded header (web component / single-spa parcel)
Build the header as a framework-agnostic custom element (`<srs-platform-header>`), served from one URL (CDN or a small static service). Both apps load it at runtime and pass in the app id and roles.
- **Pros:** Change the nav once and every app picks it up without a redeploy. Not tied to a React version. Works for future non-React apps.
- **Cons:** Shadow DOM styling and the BC design tokens need care. It's a runtime dependency, so it needs a fallback and versioning. Passing auth and roles to the header is extra wiring.
- **Effort:** Medium.

### 5. Iframe shell
A platform page renders the header and loads CATS or SITE in an iframe.
- **Pros:** Fastest to demo, and the apps are untouched.
- **Cons:** It conflicts with scope requirement 5. The URL doesn't reflect where you are inside the app, so deep links and new tabs break. You get double scrollbars and accessibility and focus problems. The Keycloak silent renew and third-party cookies inside an iframe are fragile. **Not recommended** beyond a throwaway design mock.
- **Effort:** Low, but high debt.

## Applies to any option
- **One domain, path routing:** serve the apps as `epp.gov.bc.ca/site/*` and `/cats/*` behind one route or ingress. Switching apps then feels like one product, sign-on is shared, and "return to the right context" is just the URL.
- **Single sign-on:** use the same Keycloak realm. Either share a client or rely on the realm's SSO session, so switching apps doesn't prompt a new login.
- **Migrate SITE from CRA to Vite** and align react-oidc-context. This is needed for options 2 and 3 and worth doing anyway.
- **Access to one app only:** the header gets the list of apps the user can use from their token roles, and hides the switcher when there's only one.

## Recommendation
Start with **Option 1 plus same-domain path routing**. It delivers SRS-1828 with no platform rework, and the package API (`apps[]`, `sections[]`, `roles`) carries straight over to Option 3 (the shell imports the same component) if the platform grows. Run the SITE CRA→Vite migration as a separate ticket.

## Verification (for the chosen option)
- Each app renders the header and shows only the sections its roles allow (CATS manager sees Staff; SITE sr sees SR Approvals).
- Every nav item opens in a new tab with middle-click, and pasting the URL restores the same app and section.
- Switching CATS → SITE doesn't ask for a new login.
- Existing `SideBar.test.tsx` / `MobileNavMenu.test.tsx` are updated or replaced, and both apps build and pass their tests.
