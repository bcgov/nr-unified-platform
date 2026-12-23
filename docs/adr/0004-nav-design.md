# 0004. Navigation design

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0, A2, A4

## Context
Both apps use a left side navigation. The SRS-1828 brief ([PROJECT_SCOPE.md](../PROJECT_SCOPE.md)) asks for a consistent top navigation, a clear app switch, a visible active section, role-based items and normal browser link behaviour (new tab, deep links). The platform design sample ([image.png](../image.png)) shows a two-tier header: a platform bar ("Environmental Protection Platform", utility icons) and a row of section links.

## Decision
A two-tier header, `PlatformHeader`, in `@bcgov/srs-platform-nav`:

1. **Platform bar:** BC logo, "Environmental Protection Platform" title, an app indicator, and a slot for utilities (account menu, cart, help).
2. **App indicator / switcher:** "SITE | CATS" links when the user can use both apps, with the current app marked `aria-current="true"`. With one app, its name is shown as plain text.
3. **Section row:** the current app's sections as links. The active one has `aria-current="page"`.
4. **Sub-navigation:** when the active section has children (SITE Search → Text | Map, CATS Manage → People | Staff), they appear as a second row of tabs-style links under the section row. We chose this over a dropdown because every view stays one visible click away, and every item is a real link that can open in a new tab.
5. **Mobile (< 768 px):** a menu button opens a panel that lists the same links. Escape closes it.

Sections per app:
- **CATS:** Dashboard · All Applications · Manage (People, Staff — Staff for managers only)
- **SITE staff:** Dashboard · Search (Text, Map) · SR Approvals (sr only)
- **SITE client:** Dashboard · Search (Text, Map) · Folios · Site Details · Cart
- **SITE public:** Search (Text, Map)

## Consequences
- The left navigation goes away in both apps once the flag is on (A5/A6). Every old left-nav destination stays reachable from the header.
- Full-width page layouts need checking in both apps.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Link to the final Figma file and prototype. | Designer | |
| Are "Applications", "Billing" and "My Work" in the sample image future platform items, or placeholders? | PO / designer | |
| Which utility icons are in scope (search, reports, settings, help, app launcher)? | PO / designer | |
| Should "Manage" be one section with sub-tabs, or People and Staff as top-level sections? | PO | |
