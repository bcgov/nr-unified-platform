# 0006. Shared UI components and theming for EPP/SRS

- Status: Proposed
- Date: 2026-12-31
- Jira: SRS-1840 (phase 2, "standardise on one component library"); builds on [ADR 0005](0005-styling-strategy.md)
- Proof of concept: [packages/srs-ui](../../packages/srs-ui)

## Context

SRS-1840 fixes SITE's styling foundations first: load the BC tokens once, add a Bootstrap bridge, an MUI theme and stylelint (approach 1). ADR 0005 moves those shared parts into `@bcgov/srs-platform-theme`. Both leave one question open: which **components** do CATS and SITE build new screens with? Today both apps mix Bootstrap 5 / react-bootstrap and rsuite, and SITE also uses MUI with no theme. SRS-1840 put off choosing between "MUI as the hub" and "BC Design System React components" until someone checked what the BC Design System covers. This ADR does that check and proposes a direction for the whole platform (epp.gov.bc.ca), not only SITE.

What we checked (2026-12-31):

|                                                       | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@bcgov/design-tokens`                                | Latest is **5.1.0**. Compared with the 3.2.0 both apps use: **the same 204 CSS variables, with no renames**. Only hex case, the tertiary transparent colour (`#FFFFFF00` → `rgba(…)`) and the display font shorthand changed. Ships CSS, SCSS, ESM and CJS, each also with a `bcds`/`--bcds-` prefix.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `@bcgov/design-system-react-components`               | **0.9.1** (before 1.0). Built on `react-aria-components` 1.22; works with React 16–19; pins tokens 5.1.0; needs `@bcgov/bc-sans` ^2.1 (SITE moves to 2.1 in its SRS-1840 PR). On import it injects all of its CSS from JS (41 `<style>` tags, 123 KB, 15.6 KB gzipped), including the full token list at `:root`. Has: Button, ButtonGroup, ToggleButton, TextField, TextArea, NumberField, Select, Checkbox, Radio, Switch, DatePicker, Calendar, TimeField, Dialog, Modal, AlertDialog, Menu, Tooltip, Tag, Accordion, AlertBanner, InlineAlert, Callout, ProgressBar/Circle, Header, Footer, Form. **Missing: Table, Tabs, Pagination, Breadcrumb, Toast, Combobox/autocomplete, Card, Sidebar.** SITE and CATS need most of the missing ones: search results, the site-details tabs, people lists. |
| [oat.ink](https://oat.ink/) (`@knadh/oat` 1.1.1, MIT) | Styles plain HTML and ARIA attributes (`<div role="alert" data-variant="success">`), with no framework and no build step. 32 KB of CSS + 12 KB of JS (7.3 + 4.3 KB gzipped). Tabs, dropdown and upload are small web components. About 20 theme variables with **shadcn's names** (`--primary`, `--primary-foreground`, `--muted`, `--ring`), dark mode through `light-dark()`. Used as is, it would **clash with the apps**: it styles bare `button`, `table`, `h1` globally (against Bootstrap Reboot) and puts its CSS in a cascade layer, which the apps' unlayered CSS overrides.                                                                                                                                                                                                                 |
| Tailwind / shadcn                                     | Tailwind 4.3. The shadcn CLI (4.x) supports **private namespaced registries** (`@srs/button` resolves to our own JSON files) and a choice of Radix or Base UI as the underlying primitives. ADR 0005's Tailwind findings still apply: cascade layers lose to unlayered Bootstrap, Preflight clashes with Reboot, a `tw:` prefix is needed, and CRA 5 can't run v4.                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## Options considered

### 1. Our own semantic-HTML component CSS, oat-style: `@bcgov/srs-ui` (chosen)

Plain HTML plus ARIA plus `data-variant`, styled by hand-written CSS that takes every value from the BC tokens and is scoped to a `.srs-ui` class. A theme file maps the BC tokens to shadcn-style role names. React apps get Radix-style compound components (`<Tabs.Root>`, `<Tabs.Trigger>`, `asChild`) that render exactly that markup. Non-React pages use the HTML directly, with small custom elements for the interactive parts.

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
| Accessibility primitives                       | Native HTML + our React parts (APG patterns)         | React Aria ✅             | Radix / Base UI ✅                                    |
| Data-heavy parts (table, tabs, combobox)       | We build them; table and tabs are small              | We build them             | ✅ ready-made (TanStack table, cmdk)                  |
| Not tied to one framework                      | ✅ CSS works anywhere; React components on top       | React only                | React only                                            |
| BC look and feel                               | Through tokens                                       | ✅ official               | Through tokens                                        |
| Size                                           | CSS 2.4 KB + React 2.0 KB gzipped (PoC)              | React Aria, much larger   | Grows per component                                   |
| Phase B Module Federation                      | One shared stylesheet                                | Shared singleton          | Each remote has its own copy                          |
| Updates                                        | `npm update`                                         | `npm update`              | `shadcn diff` and merge, per app                      |
| Effort                                         | 3–5 weeks for ~15 components                         | 6–10 weeks (SRS-1840)     | 2–4 weeks + SITE's Vite move                          |

## Decision

1. **Build `@bcgov/srs-ui` (option 1)** in this repo, next to `@bcgov/srs-platform-theme` (ADR 0005). Components are **semantic HTML styled by role, state and `data-*` attributes**. The CSS is the single source of the look; nothing else carries styles.
   - **React apps (the main use) import `@bcgov/srs-ui/react`.** Its components follow Radix UI's patterns: compound parts, `asChild`, controlled or uncontrolled state (`value`/`defaultValue`/`onValueChange`), `data-state` attributes, consumer handlers that can `preventDefault()` the built-in behaviour. They render the markup the CSS expects and add no classes or CSS-in-JS. The exported primitives (`Slot`, `useControllableState`, `composeEventHandlers`, `composeRefs`) let app teams build more components the same way, following [WRITING_REACT_COMPONENTS.md](../../packages/srs-ui/docs/WRITING_REACT_COMPONENTS.md).
   - **Non-React pages** use the same markup, with custom elements (`<srs-tabs>`) for behaviour.
2. **The theme uses shadcn role names, mapped from the BC tokens** (`--primary: var(--surface-color-primary-button-default, #013366)`). Components read only role names and BC layout and typography tokens. Moving to option 3 later (once SITE is on Vite and Bootstrap is gone) then means pointing a Tailwind `@theme` at the same file, not re-theming. The role-name mapping moves into `@bcgov/srs-platform-theme` when that package exists.
3. **Use BC Design System components where they're mature and we have no equivalent**, starting with DatePicker, Select, Menu and Dialog: the components with hard focus, positioning or i18n problems, which we don't hand-roll. They work inside `.srs-ui` regions (see "Combining with the BC Design System"). Re-evaluate option 2 when BC DS reaches 1.0 and covers Table and Tabs.
4. **Rules for the CSS** (enforced by [test/css.test.ts](../../packages/srs-ui/test/css.test.ts)):
   - every selector starts with `:where(.srs-ui)`, zero specificity;
   - no `@layer` and no `!important`;
   - colours only as `var()` fallbacks, each equal to the token's value;
   - the role names are set on `.srs-ui`, never `:root`;
   - every selector ends its subject with `:where(:not([class*='bcds-'], [class*='bcds-'] *))`, so no rule reaches a BC DS component or its children.
5. **New screens and regions opt in** with `class="srs-ui"`. Existing screens move only when they're touched, together with SRS-1840's CSS Modules conversion.

## Combining with the BC Design System

BC DS components and srs-ui can be used on the same screen and in the same `.srs-ui` region:

- **BC DS can't affect srs-ui.** Every one of its selectors is a `bcds-…` class (some with an element name, like `h1.bcds-react-aria-Heading`); none targets a bare element.
- **srs-ui doesn't affect BC DS.** BC DS renders real `<button>`, `<a>` and `<input>` elements, which our element rules would otherwise match. Every srs-ui selector carries the guard `:where(:not([class*='bcds-'], [class*='bcds-'] *))`, which skips a BC DS root and everything inside it. The guard sits inside `:where()`, so it adds no specificity and Bootstrap's `.btn` still wins as before. `@scope (.srs-ui) to ([class*='bcds-'])` will do the same natively once our browser baseline supports it.
- **They share a look by default**, because both read the same BC token variables. BC DS reads them directly, not our role names. To re-theme both together, override the BC token (for example `--surface-color-primary-button-default`) on the `.srs-ui` element itself. Our role names are resolved there, so overriding a token on a deeper element changes BC DS but not srs-ui.
- **Never override tokens on `:root`.** BC DS injects its own copy of the token list at `:root` at runtime, after the app's CSS, so it would reset a `:root` override silently. The 5.1.0 values equal 3.2.0's, so the duplicate is harmless otherwise.
- **Inherited text styles differ by region.** Inside `.srs-ui`, BC DS components inherit BC Sans and the token text colour. Outside, they inherit whatever the page sets (Bootstrap's `system-ui` in the apps today). BC DS sets no font on some parts, such as the DatePicker field, and assumes the page uses BC Sans. Inside `.srs-ui` is therefore the more correct place for them.
- **Requirements:** React (both apps), `@bcgov/bc-sans` ^2.1 (both apps, once SITE's SRS-1840 PR is merged), and a pinned version while BC DS is before 1.0.

## Proof of concept

[packages/srs-ui](../../packages/srs-ui), private and unpublished: Button, Alert, Table and Tabs as CSS, `<srs-tabs>` for non-React pages, and the React components Button, Alert and Tabs (Radix style). The playground has Bootstrap 5.3 and BC DS components (Button, DatePicker, InlineAlert). 182 tests.

- **Coexistence with Bootstrap** (checked in Chromium through the playground):
  - With srs-ui loaded after Bootstrap, the components render as designed.
  - Bootstrap `.btn` buttons inside a `.srs-ui` region keep their own look, including hover.
  - Bare buttons and Bootstrap tables outside the region are unchanged.
- **Load order matters, as expected.** Loaded before Bootstrap, Reboot wins the ties: buttons go square and headings take Bootstrap's sizes. Colours stay correct. This is the ADR 0005 load order, and an e2e screenshot catches it.
- **Without the token CSS**, every computed value is unchanged, because the fallbacks are right.
- **Theming:** overriding `--primary` on `.srs-ui.<theme>` re-colours buttons, links, the tab indicator and the focus ring with no component changes.
- **React components:** tests cover controlled and uncontrolled state, automatic and manual activation, arrow keys skipping disabled tabs, `preventDefault()` opt-out, `forceMount`, `asChild` passing props, class, handlers and ref to a router-style link, the error outside a `Root`, and axe. The Disclosure example in the guide is compiled and tested too. The `<srs-tabs>` element also works from React 18, but needs a ref for its events.
- **BC DS inside `.srs-ui`** (Chromium, 49 srs-ui rules checked against the 28 elements of a BC DS Button, DatePicker and InlineAlert): no srs-ui rule matches any of them, apart from `box-sizing: border-box`. That rule reaches a visually hidden `<input type="date">` that React Aria renders beside the DatePicker root, outside the guard; Bootstrap sets the same value globally, so it has no effect. All remaining differences from the same components outside `.srs-ui` are inherited text styles (font, colour, line height), as expected.
- **Accessibility:** axe finds no violations in the documented markup. Tabs follow the APG "automatic activation" pattern (arrow keys, Home/End, roving tabindex, focusable panels).
- **Specificity bugs found during the PoC**, all fixed and documented in the CSS:
  - An element name inside `:where()` drops to zero specificity and loses to Reboot.
  - `:is()` takes its most specific argument, so `:is(button, a[data-variant]):hover` outranked the tab styles.
  - The generic button `:disabled` rule (0,1,1) gave disabled tabs a grey fill; tabs now have their own (0,2,0) disabled rule.
  - jsdom tests can't catch these. A visual check of the components belongs in the SRS-1840 Playwright suite.

## Consequences

- New screens in both apps share one look and one set of components with no new framework. The package works in CRA 5, Vite, the Phase B shell, and non-React pages.
- We own and maintain the components, including keyboard behaviour for menu, combobox and toast, and their tests. These are the expensive parts. If one of them turns out too costly, use the BC DS or React Aria version for it.
- Apps must keep the ADR 0005 load order: Bootstrap, tokens, theme, srs-ui, app CSS.
- React is the primary path: new interactive components are built as React parts first. `<srs-tabs>` stays as the option for non-React pages (decided 2026-12-31); further custom elements are added only when such a page needs one, so most components exist once.
- The CSS guard against BC DS makes every selector longer (about 50 characters each). It compresses well: the CSS is 2.4 KB gzipped without comments, 4.5 KB as shipped and depends on BC DS keeping its `bcds-` class prefix. A test fails if any selector lacks the guard.
- The look follows the BC tokens but isn't the BC DS component design. A designer should review the PoC against the BC DS before more components are built.
- A move to option 3 stays cheap, because the role names already match shadcn's.
- Bootstrap, rsuite and MUI stay until the screens that use them are rebuilt.

## Open questions

| Question                                                                                                                       | Owner         | Answer                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------- | ---------------------------------------------------------------------------------------------------------- |
| Does the team accept option 1 over option 2 (BC DS React) for new screens?                                                     | Team          |                                                                                                            |
| Design review: are the PoC components acceptable against the BC Design System look?                                            | Designer      |                                                                                                            |
| Which component set comes next? Proposed: form fields (text, select, checkbox), Menu, Pagination, Breadcrumb, Toast, Combobox. | Team          |                                                                                                            |
| Use BC DS DatePicker, Select, Menu and Dialog inside `.srs-ui` screens instead of building our own? (Proposed: yes.)           | Team          |                                                                                                            |
| Keep the custom elements (`<srs-tabs>`) for non-React pages, or support only the CSS and React components?                     | Team          | Keep `<srs-tabs>` as an option for future development; React components are the primary path (2026-12-31). |
| Should SITE's move to Vite be planned, which would make option 3 (Tailwind) possible later?                                    | Platform team |                                                                                                            |
| Move both apps to design-tokens 5.x now that the names are confirmed unchanged?                                                | Platform team |                                                                                                            |
