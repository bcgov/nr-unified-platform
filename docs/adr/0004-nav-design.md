# 0004. Navigation design

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0, A2, A4
- Design: [Figma prototype "SRS Platform (New)"](https://www.figma.com/proto/Od21HUFMoqh2JikgmxH1Ss/SRS-Platform--New-?page-id=0%3A1&node-id=1-672&starting-point-node-id=1%3A672&scaling=scale-down-width&content-scaling=fixed) (Figma sign-in required), frame "SRS - My Submissions"; sample in [image.png](../image.png)

## Context
Both apps use a left side navigation. The SRS-1828 brief ([PROJECT_SCOPE.md](../PROJECT_SCOPE.md)) asks for a consistent top navigation, a clear app switch, a visible active section, role-based items and normal browser link behaviour (new tab, deep links). The Figma platform design defines a header, a subheader and a left program rail, optimised for 1440 px, 768 px and 375 px.

## Decision
Unified navigation has three parts, all in `@bcgov/srs-platform-nav`. This ADR covers the proof of concept (PoC); later items are listed under open questions.

1. **Top bar (54 px)**, `PlatformHeader`: BC logo, a 32 px divider and "Environmental Protection Platform" (bold H4). On the right, a utilities slot for the design's 40 px icon buttons (search, reports, settings, help, app menu), filled by each app.
2. **Second row (40 px)**: the **SRS apps**, "Site Registry" (SITE) | "Applications" (CATS) | "Billing" | "My Work". The current app is underlined in link colour. **Each app's links follow right after its own tab**, for every app the user can use, and stay in the same place whichever app is current (designer decisions, 2026-12-23): `Site Registry | SR Approvals | Applications | Manage | Billing | My Work`. A 24 px divider separates **every item** in the row, including an app's own links (2026-12-29). Each app's links are filtered by that app's roles. Items not built yet (Billing and My Work until they have URLs) are **shown by default**; an app can hide them with `showNotImplemented={false}`, or hide any item by id from config (`hidden`). App tabs and other apps' links are plain `<a href>` (full page load); the current app's links go through its router (`renderLink`). A user with one app still sees that app's name. The current page has `aria-current="page"` and is underlined.
3. **Program rail (60 px)**, `ProgramRail` / `PlatformLayout`: one 40 px icon per program area (SRS, IPM, ORI, HAZ in the design), with the current one outlined in 2 px #053662. SITE and CATS are both part of Site Remediation Services, so SRS is the current program in both; `resolvePlatformNav` returns the list with SRS linking to the current app's entry page. IPM, ORI and HAZ are shown disabled (greyed out, not links, named "not available yet" for screen readers) until those programs exist (2026-12-29). The rail is hidden when there is only one program.

The header spans the full width of the window, with left and right padding as wide as the program rail (60 px), so it lines up with the page next to the rail; below 1024 px the padding is 24 px, so the second row fits on one line (2026-12-29; the Figma 1440 px frame centres it in a 1116 px slot, which `--srs-pnav-content-width` can restore). Below 768 px the second row, the rail and the utilities move into a menu (programs, then each app with its links indented under it, then the utilities).

Links per app (PoC):
- **CATS staff:** Manage → `/people`. It also counts as current on `/person/*` and `/staff`. The app tab itself (Applications) leads to the CATS entry URL. Today CATS `/` renders the People search, the same page as `/people`.
- **SITE staff:** SR Approvals → `/review`, for site registrars only. The app tab (Site Registry) leads to the **Search page, redesigned with a Map/List toggle, as the Site Registry home screen**. Building that page is app work (A4/A6), not part of this package.
- **SITE client and public users keep today's SITE header** for the PoC. `resolvePlatformNav` returns `showPlatformNav: false` for them (and for anyone without access to the current app); the app renders its existing header in that case.

Dashboards (CATS and SITE), the Text/Map search pages as separate links, and the client items (Folios, Site Details, Cart) are out of scope for the PoC.

Styling uses `@bcgov/design-tokens` 3.2.0 CSS variables (for example `--typography-bold-h4`, `--typography-regular-small-body`, `--surface-color-border-default`, `--surface-color-background-dark-blue`), with the token values as fallbacks.

## Consequences
- For staff, the left navigation in both apps goes away once the flag is on (A5/A6). Dashboards and the separate search pages are no longer linked from the navigation; they must stay reachable by URL, or be retired, until the open questions below are answered.
- CATS Staff (manager only) is reached from the People page, not from the header.
- The CATS applications list (`/applications`, "All Applications" in today's side nav) has no navigation link in the PoC.
- SITE needs two layouts during the PoC: the platform layout for staff and the current header for clients and the public.
- The page background in the design is #EDEBE9 with white content cards; the apps' layouts need adjusting.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Do the CATS and SITE dashboards stay, and if so where are they linked from (app tab, utilities, a link in the second row)? | PO | |
| When do SITE clients and the public move to the platform navigation, and where do Folios, Site Details and Cart go? | PO / designer | |
| Is reaching CATS Staff from the People page enough, or does Manage need a sub-menu? | PO | |
| Should the CATS app tab (Applications) open the applications list (`/applications`) instead of today's `/` (People search)? Without that, the list is not linked from the navigation. | PO / CATS team | |
| Search with the Map/List toggle as the Site Registry home: does it replace `/search` and `/map`, and which URL is the home (A4)? | PO / SITE team | |
| Full names, URLs and icon images (SRS.png, IPM.png, ORI.png, HAZ.png) for the rail programs. Who decides who can see each? | PO / designer | |
| Are "Billing" and "My Work" real apps? Which URLs, and who builds them? (The package has them as placeholders, shown with link `#` until a URL is configured.) | PO | |
| What do the top-bar utilities (search, reports, settings, help, app menu) do in each app? | PO / designer | |
| Should the 1116 px content slot also apply to page content, or only to the header? | Designer | Neither for now: the header is full width (2026-12-29). |
