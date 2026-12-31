# 0005. Styling strategy and the platform theme package

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828; builds on SRS-1840 (SITE "Frontend styling: single source of truth")

## Context

CATS and SITE share a styling stack, and both have the same problems:

|                               | CATS (Vite 6)                                                    | SITE (CRA 5)                                        |
| ----------------------------- | ---------------------------------------------------------------- | --------------------------------------------------- |
| Design tokens                 | `@bcgov/design-tokens` 3.2.0, about 1,080 `var()` uses           | 3.2.0, about 720 uses, loaded only via `Search.tsx` |
| BC Sans                       | `@bcgov/bc-sans` ^2.1.0 (family `"BC Sans"`, matches the tokens) | 1.0.1 (family `"BCSans"`, does not match)           |
| Bootstrap 5 / react-bootstrap | yes                                                              | yes                                                 |
| rsuite                        | yes                                                              | yes                                                 |
| MUI                           | no                                                               | 6.3.0, no theme                                     |
| react-pdf                     | yes                                                              | yes                                                 |
| CSS files                     | 67, of which 16 are CSS Modules                                  | 65, no CSS Modules                                  |

SRS-1840 measured SITE: 182 hard-coded hex values, 322 `!important`, 14 different breakpoints, no z-index scale, and global class names overridden in many places (`.SITE-Button` in 37). It chose "BC tokens as-is, enforced" (approach 1): load the tokens once, fix the font name, add a Bootstrap bridge, an MUI theme, a PDF theme, app tokens for z-index and breakpoints, and stylelint rules. As written, all of that would live inside SITE, and CATS would have to repeat it.

The scoping problem (each module needs its own class names so it doesn't collide with others) was also raised, with Tailwind as a possible fix. SRS-1840 rated Tailwind for SITE at 5–8 weeks (approach 5). Our own check found more costs:

- Tailwind v4 puts its utilities in a CSS cascade layer, and unlayered CSS beats layered CSS regardless of specificity. The apps' existing global CSS and Bootstrap would override Tailwind classes unless every utility is marked `!important`.
- Tailwind's base reset (Preflight) conflicts with Bootstrap's Reboot; it has to be switched off. Many of its class names also exist in Bootstrap with different rules (`container`, `p-2`, `m-3`, `border`, `rounded`, `shadow`, `text-center`), so a prefix (`tw:`) is needed.
- v4 integrates through PostCSS (`@tailwindcss/postcss`), which CRA 5 doesn't let you configure. SITE would be limited to Tailwind v3 until it moves to Vite.
- v4 needs Chrome 111, Safari 16.4 or Firefox 128 or newer.

## Decision

1. **The BC design tokens stay the single source of truth** for both apps and for the platform packages, as SRS-1840 decided. Nothing in this repo defines a colour, font or spacing value of its own if a token exists.
2. **The shared parts of SRS-1840 move into a new package, `@bcgov/srs-platform-theme`**, in this repo, consumed by CATS and SITE. It holds the pieces that are the same in both apps: the font fix, the Bootstrap bridge, the app tokens (z-index, breakpoints, map colours), the MUI theme options and the react-pdf theme. A second package, `@bcgov/srs-stylelint-config`, holds the guard rails. Details under "Package design".
3. **Scoping: CSS Modules for app code.** New and touched components use `*.module.css`; global CSS is converted module by module, starting with the most-overridden classes (`.SITE-Button`, `.side-bar`). Both CRA 5 and Vite support CSS Modules with no new dependency, and CATS already uses them.
4. **Tailwind is not adopted platform-wide.** A trial on one new screen is allowed (see "Tailwind trial"); a later ADR decides on wider use based on it.
5. **Published platform packages use plain CSS with prefixed BEM class names** (`srs-pnav__*` today) and token variables with the token values as fallbacks. A library must not require its consumers to run a CSS build step such as Tailwind.

## Package design

### `@bcgov/srs-platform-theme`

```
packages/platform-theme/
  src/css/
    fonts.css             # "BC Sans" alias for bc-sans 1.x files (only until SITE upgrades)
    app-tokens.css        # --srs-z-*, --srs-color-map-*: values the BC tokens don't cover
    bootstrap-bridge.css  # --bs-* variables set from the BC tokens
    index.css             # @imports the three above in order
  src/js/
    breakpoints.ts        # { sm: 576, md: 768, lg: 992, xl: 1200 } + media query helpers
    zIndex.ts             # the same scale as app-tokens.css
    muiThemeOptions.ts    # plain ThemeOptions object, no MUI import
    pdfTheme.ts           # colours and font sizes for react-pdf StyleSheets
    index.ts
  scripts/check-css.ts    # every var(--…) used exists in the tokens or app-tokens
  test/                   # token checks, JS/CSS parity, snapshots
```

How each part is built:

- **CSS is hand-written and copied to `dist/css/` as-is** (no bundling, no PostCSS), so it works the same in CRA and Vite. Consumers import `@bcgov/srs-platform-theme/css` (the `index.css` entry) or a single file.
- **JS is built like `@bcgov/srs-platform-nav`:** Vite library mode, ES2019, ESM + CJS, bundled `.d.ts`, no `import.meta` (CRA 5).
- **Token values are read at runtime from `@bcgov/design-tokens/js/index.js`** (ESM) or `/cjs/index.js`, never copied. `@bcgov/design-tokens` is a peer dependency (`^3.2.0`), so bumping the app's token version updates the MUI and PDF themes too. Example:

  ```ts
  import * as t from '@bcgov/design-tokens/js/index.js';
  export const pdfTheme = {
    color: {
      text: t.typographyColorPrimary,
      muted: t.typographyColorSecondary,
      border: t.surfaceColorBorderDefault,
    },
    fontFamily: 'BC Sans',
  };
  ```

- **`muiThemeOptions` is a plain object**, so the package has no MUI dependency. SITE calls `createTheme(muiThemeOptions)` and wraps the app in `ThemeProvider`. CATS doesn't use MUI and ignores it.
- **Breakpoints ship as JS constants and are documented in CSS**, because a CSS custom property cannot be used inside `@media`. The stylelint config enforces the allowed values in media queries instead.
- **z-index ships twice, as CSS variables and JS constants**, with a test that both lists are equal. Leaflet, MUI (its default 1300 for modals) and Bootstrap (1050–1070) are placed on the one scale.
- **The font alias is temporary.** `fonts.css` registers `"BC Sans"` with `@font-face` rules pointing at the bc-sans 1.x font files, so the tokens' font name resolves. Once SITE moves to bc-sans 2.x it is removed and `@bcgov/bc-sans` ^2 becomes the only supported version.
- **Tests:** every `var(--…)` in the CSS exists in the tokens or app tokens; every fallback equals the token value (the same check `@bcgov/srs-platform-nav` already runs); CSS and JS z-index and breakpoint lists match; snapshot tests for `muiThemeOptions` and `pdfTheme` so a token bump shows up as a reviewed diff.

**Load order in the apps** (fixes SRS-1840 B3 and B4), once, in the app's entry file:

```ts
import 'bootstrap/dist/css/bootstrap.min.css';
import '@bcgov/design-tokens/css/variables.css';
import '@bcgov/bc-sans/css/BC_Sans.css';
import '@bcgov/srs-platform-theme/css';
import '@bcgov/srs-platform-nav/style.css';
import './index.css'; // app CSS last
```

### `@bcgov/srs-stylelint-config`

A shareable stylelint config (`stylelint` as a peer dependency):

- `color-no-hex`, allowing a hex only as a `var()` fallback;
- a rule rejecting unknown `var(--…)` names, using a list generated at build time from `@bcgov/design-tokens/css/variables.css` and `app-tokens.css`;
- `declaration-no-important` as a warning;
- media queries limited to the platform breakpoints;
- `selector-class-pattern` relaxed for `*.module.css`.

Each app's `.stylelintrc` extends it. It runs in the pre-commit hook first and becomes a CI check later, following SRS-1840's sequencing.

### Release

Both packages use the existing workspace, Changesets and release workflow, and publish to GitHub Packages like `@bcgov/srs-platform-nav` (ADR 0001).

## Tailwind trial

If the team wants to evaluate Tailwind, do it on one new screen, for example the Site Registry Map/List page (ADR 0004), in CATS or after SITE moves to Vite:

- import only `tailwindcss/theme.css` and `tailwindcss/utilities.css`, with `prefix(tw)`, and skip Preflight;
- replace Tailwind's default theme with one generated from the BC tokens, shipped as `@bcgov/srs-platform-theme/tailwind/theme.css`;
- keep it to that screen, and record in a follow-up ADR how it went against CSS Modules: speed, readability, conflicts with Bootstrap and the global CSS.

## Consequences

- SRS-1840 PR 1 and PR 3 shrink in SITE: the bridge, theme and lint parts come from the packages, leaving the load order, the undefined-variable fixes and the hex clean-up in the app.
- CATS gets the same foundations with little work: it already has bc-sans 2.x and loads the tokens globally.
- Both apps carry one more dependency each, and a token bump now goes through the packages' tests.
- CSS Modules leave existing global CSS in place until each module is converted. Collisions decrease gradually, not at once.
- The bc-sans 1.x font alias is debt to remove once SITE upgrades.
- Nothing here removes Bootstrap, rsuite or MUI. Choosing one component library stays phase 2 of SRS-1840; [ADR 0006](0006-srs-ui-components.md) proposes it.

## Open questions

| Question                                                                                                         | Owner         | Answer                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| Does CATS adopt SRS-1840's sequencing (e2e baselines first, then the theme), or take the theme package directly? | CATS lead     |                                                                                                           |
| Should SITE upgrade to `@bcgov/bc-sans` 2.x in SRS-1840 PR 1, making the font alias unnecessary?                 | SITE lead     | Yes: SITE moves to 2.1 in its SRS-1840 PR, so the theme package doesn't need the font alias (2026-12-31). |
| Which v3 tokens replace the v2 leftovers (`#003366`, `#d13438`, `#313132`, `#385a8a`)?                           | Designer      |                                                                                                           |
| Do we want the Tailwind trial, and on which screen?                                                              | Team          |                                                                                                           |
| When do the apps move to design-tokens 5.x? The theme package would follow in a major version.                   | Platform team |                                                                                                           |
