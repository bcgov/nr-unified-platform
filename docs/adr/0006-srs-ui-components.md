# 0006. Shared UI components and theming for EPP/SRS

- Status: Proposed
- Date: 2026-12-31
- Jira: SRS-1840 (phase 2, "standardise on one component library"); builds on [ADR 0005](0005-styling-strategy.md)
- Proof of concept: [packages/srs-ui](../../packages/srs-ui)

## Context

SRS-1840 fixes SITE's styling foundations first: load the BC tokens once, add a Bootstrap bridge, an MUI theme and stylelint (approach 1). ADR 0005 moves those shared parts into `@bcgov/srs-platform-theme`. Both leave one question open: which **components** do CATS and SITE build new screens with? Today both apps mix Bootstrap 5 / react-bootstrap and rsuite, and SITE also uses MUI with no theme. SRS-1840 put off choosing between "MUI as the hub" and "BC Design System React components" until someone checked what the BC Design System covers. This ADR does that check and proposes a direction for the whole platform (epp.gov.bc.ca), not only SITE.

What we checked (2026-12-31):

|                                                       | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@bcgov/design-tokens`                                | Latest is **5.1.0**. Compared with the 3.2.0 both apps use: **the same 204 CSS variables, with no renames**. Only hex case, the tertiary transparent colour (`#FFFFFF00` → `rgba(…)`) and the display font shorthand changed. Ships CSS, SCSS, ESM and CJS, each also with a `bcds`/`--bcds-` prefix.                                                                                                                                                                                                                                                                                                                                          |
| `@bcgov/design-system-react-components`               | **0.9.1** (before 1.0). Built on `react-aria-components` 1.22; works with React 16–19; pins tokens 5.1.0; needs `@bcgov/bc-sans` ^2.1 (SITE is on 1.0.1). Has: Button, ButtonGroup, ToggleButton, TextField, TextArea, NumberField, Select, Checkbox, Radio, Switch, DatePicker, Calendar, TimeField, Dialog, Modal, AlertDialog, Menu, Tooltip, Tag, Accordion, AlertBanner, InlineAlert, Callout, ProgressBar/Circle, Header, Footer, Form. **Missing: Table, Tabs, Pagination, Breadcrumb, Toast, Combobox/autocomplete, Card, Sidebar.** SITE and CATS need most of the missing ones: search results, the site-details tabs, people lists. |
| [oat.ink](https://oat.ink/) (`@knadh/oat` 1.1.1, MIT) | Styles plain HTML and ARIA attributes (`<div role="alert" data-variant="success">`), with no framework and no build step. 32 KB of CSS + 12 KB of JS (7.3 + 4.3 KB gzipped). Tabs, dropdown and upload are small web components. About 20 theme variables with **shadcn's names** (`--primary`, `--primary-foreground`, `--muted`, `--ring`), dark mode through `light-dark()`. Used as is, it would **clash with the apps**: it styles bare `button`, `table`, `h1` globally (against Bootstrap Reboot) and puts its CSS in a cascade layer, which the apps' unlayered CSS overrides.                                                         |
| Tailwind / shadcn                                     | Tailwind 4.3. The shadcn CLI (4.x) supports **private namespaced registries** (`@srs/button` resolves to our own JSON files) and a choice of Radix or Base UI as the underlying primitives. ADR 0005's Tailwind findings still apply: cascade layers lose to unlayered Bootstrap, Preflight clashes with Reboot, a `tw:` prefix is needed, and CRA 5 can't run v4.                                                                                                                                                                                                                                                                             |

## Options considered

### 1. Our own semantic-HTML component CSS, oat-style: `@bcgov/srs-ui` (chosen)

Plain HTML plus ARIA plus `data-variant`, styled by hand-written CSS that takes every value from the BC tokens and is scoped to a `.srs-ui` class. The few interactive parts (tabs, later menu, combobox and toast) are small custom elements. A theme file maps the BC tokens to shadcn-style role names.

### 2. BC Design System React components plus a gap-fill package

Re-export `@bcgov/design-system-react-components` and add the missing components (Table, Tabs, Pagination, Breadcrumb, Toast, Combobox, Card), built on `react-aria-components` and styled with tokens.

### 3. A shadcn registry with Tailwind and the BC tokens

This repo hosts an `@srs` shadcn registry (static JSON) with a Tailwind v4 `@theme` built from the BC tokens and Radix or Base UI primitives. Each app copies components in with `npx shadcn add @srs/data-table`.

### Comparison

|                                                | 1. srs-ui (oat-style)                                | 2. BC DS React + gap-fill | 3. shadcn + Tailwind                                  |
| ---------------------------------------------- | ---------------------------------------------------- | ------------------------- | ----------------------------------------------------- |
| How it ships                                   | npm package, versioned                               | npm package, versioned    | Code copied into each app from a registry             |
| Single source of truth (SRS-1840's root cause) | ✅ one package                                       | ✅ one package            | ⚠️ tokens yes; components drift per app after copying |
| Build step in the apps                         | None                                                 | None                      | Tailwind/PostCSS                                      |
| CRA 5 (SITE today)                             | ✅                                                   | ✅                        | ❌ SITE must move to Vite first                       |
| Works alongside Bootstrap, rsuite and MUI      | ✅ zero-specificity scope, tested with Bootstrap 5.3 | ✅                        | ⚠️ layers, Preflight, prefix                          |
| Accessibility primitives                       | Native HTML + our custom elements                    | React Aria ✅             | Radix / Base UI ✅                                    |
| Data-heavy parts (table, tabs, combobox)       | We build them; table and tabs are small              | We build them             | ✅ ready-made (TanStack table, cmdk)                  |
| Not tied to one framework                      | ✅ HTML + custom elements                            | React only                | React only                                            |
| BC look and feel                               | Through tokens                                       | ✅ official               | Through tokens                                        |
| Size                                           | CSS 4.0 KB + JS 1.3 KB gzipped (PoC)                 | React Aria, much larger   | Grows per component                                   |
| Phase B Module Federation                      | One shared stylesheet                                | Shared singleton          | Each remote has its own copy                          |
| Updates                                        | `npm update`                                         | `npm update`              | `shadcn diff` and merge, per app                      |
| Effort                                         | 3–5 weeks for ~15 components                         | 6–10 weeks (SRS-1840)     | 2–4 weeks + SITE's Vite move                          |

## Decision

1. **Build `@bcgov/srs-ui` (option 1)** in this repo, next to `@bcgov/srs-platform-theme` (ADR 0005). Components are **semantic HTML styled by role, state and `data-*` attributes**: CSS for the static ones, small custom elements for the interactive ones. React apps use them as plain JSX. There is no React wrapper layer unless a component needs one.
2. **The theme uses shadcn role names, mapped from the BC tokens** (`--primary: var(--surface-color-primary-button-default, #013366)`). Components read only role names and BC layout and typography tokens. Moving to option 3 later (once SITE is on Vite and Bootstrap is gone) then means pointing a Tailwind `@theme` at the same file, not re-theming. The role-name mapping moves into `@bcgov/srs-platform-theme` when that package exists.
3. **Use BC Design System components where they're mature and we have no equivalent**, starting with DatePicker. Re-evaluate option 2 when BC DS reaches 1.0 and covers Table and Tabs.
4. **Rules for the CSS** (enforced by [test/css.test.ts](../../packages/srs-ui/test/css.test.ts)):
   - every selector starts with `:where(.srs-ui)`, zero specificity;
   - no `@layer` and no `!important`;
   - colours only as `var()` fallbacks, each equal to the token's value;
   - the role names are set on `.srs-ui`, never `:root`.
5. **New screens and regions opt in** with `class="srs-ui"`. Existing screens move only when they're touched, together with SRS-1840's CSS Modules conversion.

## Proof of concept

[packages/srs-ui](../../packages/srs-ui), private and unpublished: Button, Alert, Table and Tabs (`<srs-tabs>`), a playground with Bootstrap 5.3, and 154 tests.

- **Coexistence with Bootstrap** (checked in Chromium through the playground):
  - With srs-ui loaded after Bootstrap, the components render as designed.
  - Bootstrap `.btn` buttons inside a `.srs-ui` region keep their own look, including hover.
  - Bare buttons and Bootstrap tables outside the region are unchanged.
- **Load order matters, as expected.** Loaded before Bootstrap, Reboot wins the ties: buttons go square and headings take Bootstrap's sizes. Colours stay correct. This is the ADR 0005 load order, and an e2e screenshot catches it.
- **Without the token CSS**, every computed value is unchanged, because the fallbacks are right.
- **Theming:** overriding `--primary` on `.srs-ui.<theme>` re-colours buttons, links, the tab indicator and the focus ring with no component changes.
- **React 18:** a test renders `<srs-tabs>` from React, re-renders with an added tab, and checks that the selection and ARIA wiring survive. Change events come through a ref listener.
- **Accessibility:** axe finds no violations in the documented markup. Tabs follow the APG "automatic activation" pattern (arrow keys, Home/End, roving tabindex, focusable panels).
- **Specificity bugs found during the PoC**, both fixed and documented in the CSS:
  - An element name inside `:where()` drops to zero specificity and loses to Reboot.
  - `:is()` takes its most specific argument, so `:is(button, a[data-variant]):hover` outranked the tab styles.
  - jsdom tests can't catch these. A visual check of the components belongs in the SRS-1840 Playwright suite.

## Consequences

- New screens in both apps share one look and one set of components with no new framework. The package works in CRA 5, Vite, the Phase B shell, and non-React pages.
- We own and maintain the components, including keyboard behaviour for menu, combobox and toast, and their tests. These are the expensive parts. If one of them turns out too costly, use the BC DS or React Aria version for it.
- Apps must keep the ADR 0005 load order: Bootstrap, tokens, theme, srs-ui, app CSS.
- The look follows the BC tokens but isn't the BC DS component design. A designer should review the PoC against the BC DS before more components are built.
- A move to option 3 stays cheap, because the role names already match shadcn's.
- Bootstrap, rsuite and MUI stay until the screens that use them are rebuilt.

## Open questions

| Question                                                                                                                       | Owner         | Answer |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------- | ------ |
| Does the team accept option 1 over option 2 (BC DS React) for new screens?                                                     | Team          |        |
| Design review: are the PoC components acceptable against the BC Design System look?                                            | Designer      |        |
| Which component set comes next? Proposed: form fields (text, select, checkbox), Menu, Pagination, Breadcrumb, Toast, Combobox. | Team          |        |
| Use BC DS DatePicker inside `.srs-ui` screens, or build our own? It needs bc-sans 2.x in SITE.                                 | SITE lead     |        |
| Should SITE's move to Vite be planned, which would make option 3 (Tailwind) possible later?                                    | Platform team |        |
| Move both apps to design-tokens 5.x now that the names are confirmed unchanged?                                                | Platform team |        |
