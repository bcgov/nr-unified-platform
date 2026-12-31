# @bcgov/srs-ui (proof of concept)

UI components for the SRS applications (CATS, SITE), written as **plain semantic HTML** and styled from the **BC design tokens**. The idea comes from [oat.ink](https://oat.ink/): no framework, no build step in the app, and a few kilobytes of CSS. React apps use **Radix-style components** that render that markup. See [ADR 0006](../../docs/adr/0006-srs-ui-components.md).

> Private and unpublished (`"private": true`, version 0.0.0). It exists to compare this approach with the BC Design System React components before the team decides.

| Component | Markup                                                                                                                                 | JS                          |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Button    | `<button>`, `data-variant="secondary \| tertiary \| danger"`, `data-size="small"`; `<a data-variant>` for links that look like buttons | none                        |
| Alert     | `role="status"` or `role="alert"` with `data-variant="info \| success \| warning \| danger"`                                           | none                        |
| Table     | `<table>`, `data-variant="striped"`, `aria-sort` on `<th>`, `data-align="end"`, `data-scroll="x"` wrapper                              | none (sorting is app logic) |
| Tabs      | `role="tablist"`, `role="tab"`, `role="tabpanel"` inside `<srs-tabs>`                                                                  | `<srs-tabs>` custom element |

## Use in React (the main use)

```ts
// Once, in the app's entry file, after Bootstrap (ADR 0005 load order):
import 'bootstrap/dist/css/bootstrap.min.css';
import '@bcgov/design-tokens/css/variables.css';
import '@bcgov/bc-sans/css/BC_Sans.css';
import '@bcgov/srs-ui/css';
```

```tsx
import { Alert, Button, Tabs } from '@bcgov/srs-ui/react';
import { Link } from 'react-router-dom';

<main className="srs-ui">
  <Alert variant="success">Site 182 updated.</Alert>
  <Tabs.Root defaultValue="summary">
    <Tabs.List aria-label="Site details">
      <Tabs.Trigger value="summary">Summary</Tabs.Trigger>
      <Tabs.Trigger value="participants">Participants</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="summary">…</Tabs.Content>
    <Tabs.Content value="participants">
      <table data-variant="striped">…</table>
    </Tabs.Content>
  </Tabs.Root>
  <Button variant="secondary">Cancel</Button>
  <Button asChild>
    <Link to="/sites/new">New site</Link>
  </Button>
</main>;
```

The components follow [Radix UI](https://www.radix-ui.com/primitives)'s patterns, but come styled by the srs-ui CSS:

- compound parts (`Tabs.Root` / `List` / `Trigger` / `Content`);
- controlled (`value` + `onValueChange`) or uncontrolled (`defaultValue`) state;
- `asChild`, to render a router `<Link>` as a button;
- `data-state` attributes;
- consumer handlers that run first and can cancel the built-in behaviour with `event.preventDefault()`.

To build more components the same way, use the exported primitives (`Slot`, `useControllableState`, `composeEventHandlers`, `composeRefs`) and follow **[docs/WRITING_REACT_COMPONENTS.md](docs/WRITING_REACT_COMPONENTS.md)**. It has a complete Disclosure example, which [test/guide-example.test.tsx](test/guide-example.test.tsx) compiles and tests.

| React component                              | Renders                                                | Props                                                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`                                     | `<button type="button" data-variant>`                  | `variant`, `size`, `asChild`                                                                                                                           |
| `Alert`                                      | `<div role="status">`, or `role="alert"` when `urgent` | `variant`, `urgent`                                                                                                                                    |
| `Tabs.Root` / `List` / `Trigger` / `Content` | tablist / tab / tabpanel with ARIA wiring              | `value`, `defaultValue`, `onValueChange`, `activationMode`, `orientation`; `Trigger`: `value`, `disabled`, `asChild`; `Content`: `value`, `forceMount` |

## With BC Design System components

BC DS components (`@bcgov/design-system-react-components`) can go inside a `.srs-ui` region. Every srs-ui selector skips elements with a `bcds-` class and their children, so BC DS keeps its own look. Use BC DS for DatePicker, Select, Menu and Dialog rather than building our own. To re-theme both, override a **BC token** on the `.srs-ui` element (never `:root`: BC DS re-injects the tokens there at runtime). Details: [ADR 0006, "Combining with the BC Design System"](../../docs/adr/0006-srs-ui-components.md#combining-with-the-bc-design-system).

## Use without React

```ts
// Once, in the app's entry file, after Bootstrap (ADR 0005 load order):
import 'bootstrap/dist/css/bootstrap.min.css';
import '@bcgov/design-tokens/css/variables.css';
import '@bcgov/bc-sans/css/BC_Sans.css';
import '@bcgov/srs-ui/css';
import '@bcgov/srs-ui'; // registers <srs-tabs>
```

Then wrap a new screen or region in `class="srs-ui"`:

```tsx
<main className="srs-ui">
  <div role="status" data-variant="success">
    Site 182 updated.
  </div>
  <srs-tabs>
    <div role="tablist" aria-label="Site details">
      <button role="tab">Summary</button>
      <button role="tab">Participants</button>
    </div>
    <div role="tabpanel">…</div>
    <div role="tabpanel">
      <table data-variant="striped">…</table>
    </div>
  </srs-tabs>
  <button type="button" data-variant="secondary">
    Cancel
  </button>
  <button type="submit">Save</button>
</main>
```

**`<srs-tabs>` from React 18** (prefer `Tabs` from `@bcgov/srs-ui/react`): add `/// <reference types="@bcgov/srs-ui/jsx" />` to the app's `react-app-env.d.ts` or `vite-env.d.ts` for the `<srs-tabs>` JSX types. React 18 sets attributes, not properties, on custom elements, and doesn't map `onXxx` props to custom events. Use `selected-index="1"`, and listen for `srs-tab-change` with a ref (see [test/react.test.tsx](test/react.test.tsx)). The element owns `aria-selected`, `aria-controls`, `tabindex` and `hidden`, so don't set them from React.

## How the CSS is built

- **`theme.css`** maps BC tokens to role names (`--primary`, `--primary-foreground`, `--muted`, `--border`, `--ring`, `--danger-surface`, …). The names follow shadcn/ui and oat, so a later Tailwind or shadcn setup can read the same file. The variables are set on `.srs-ui`, not `:root`.
- **Every selector starts with `:where(.srs-ui)`**, which has zero specificity: `:where(.srs-ui) button` weighs the same as a bare `button`.
  - The package wins over Bootstrap Reboot only by **loading after it**. The playground's "wrong order" switch shows what breaks otherwise: square buttons and Bootstrap heading sizes.
  - Any class beats it. Legacy `.btn` markup inside a `.srs-ui` region keeps its Bootstrap look, and an app overrides a style with one class.
- **No `@layer` and no `!important`.** CSS outside a layer beats layered CSS, so the apps' unlayered CSS would win (ADR 0005).
- Colours appear only as `var()` fallbacks equal to the token values, so the page looks the same without the token CSS.
- **Re-theme** by overriding role names, for example `.srs-ui.my-theme { --primary: …; }`. Two classes (0,2,0) win whatever the load order.
- **BC DS guard:** every selector ends its subject with `:where(:not([class*='bcds-'], [class*='bcds-'] *))`, at no extra specificity.

[test/css.test.ts](test/css.test.ts) enforces these rules: tokens exist, fallbacks match, no hex outside fallbacks, scoping, the BC DS guard (also checked with `element.matches()`), no `@layer` or `!important`.

## Develop

```sh
npm run dev -w @bcgov/srs-ui        # playground on :5181, with Bootstrap 5.3 and switches
npm run build -w @bcgov/srs-ui
npm test -w @bcgov/srs-ui           # run after build: dist.test.ts checks the output
```

The playground has switches for Bootstrap on/off, the wrong load order, the token CSS off (fallbacks only), and a theme override. It also shows the React components, and BC DS Button, DatePicker and InlineAlert inside and outside a `.srs-ui` region.
