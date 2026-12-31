# Writing a React component for `@bcgov/srs-ui/react`

The React components follow the patterns of [Radix UI](https://www.radix-ui.com/primitives): compound parts, `asChild`, controlled or uncontrolled state, `data-state` attributes. Unlike Radix, they come **already styled**, with the srs-ui CSS. A component renders the semantic markup the CSS expects (roles, `aria-*`, `data-variant`) and adds no class names and no CSS-in-JS. The same markup without React (or with the `<srs-tabs>` element) looks identical.

The reference implementation is [src/react/Tabs.tsx](../src/react/Tabs.tsx); its comments are numbered to match the steps below. The building blocks are in [src/react/primitives.tsx](../src/react/primitives.tsx), and app code can import them from `@bcgov/srs-ui/react` too.

## When to write one, and when not

Write one when the markup and keyboard behaviour are simple and well specified by the [WAI-ARIA Authoring Practices (APG)](https://www.w3.org/WAI/ARIA/apg/patterns/): tabs, disclosure, accordion, alert, button, breadcrumb, pagination.

**Don't hand-roll** components with hard focus, positioning or internationalisation problems: combobox, menu, date picker, dialog, popover. Use the BC Design System component if it exists (DatePicker, Select, Menu, Dialog). Otherwise build on `react-aria-components` and style it with the same tokens. BC DS components work inside a `.srs-ui` region (ADR 0006, "Combining with BC DS").

## The recipe

### 1. One context per component, created by `Root`

```tsx
const DisclosureContext = createContext<DisclosureContextValue | null>(null);

function useDisclosureContext(part: string) {
  const context = useContext(DisclosureContext);
  if (!context) throw new Error(`<Disclosure.${part}> must be used inside <Disclosure.Root>.`);
  return context;
}
```

Parts read the context, never props drilled from `Root`. The error names the part, so misuse fails loudly in development.

### 2. `Root` owns the state, controlled or uncontrolled

```tsx
const [open, setOpen] = useControllableState({
  prop: openProp,
  defaultProp: defaultOpen ?? false,
  onChange: onOpenChange,
});
```

The prop names are always a triple, as in Radix: `value` / `defaultValue` / `onValueChange` (or `open` / `defaultOpen` / `onOpenChange`). Without `value` the component keeps its own state; with it the parent does, and a click only calls `onValueChange`.

### 3. Each part renders one native element with the right role

Use the element the platform gives you (`<button>`, `<a>`, `<table>`) and add only the ARIA the APG pattern lists. Spread `...props` **after** your own attributes, so consumers can override, and forward the ref (`forwardRef`, needed while the apps are on React 18).

### 4. `asChild` for parts that render an interactive element

```tsx
const Comp = asChild ? Slot : 'button';
return <Comp ref={ref} type={asChild ? undefined : 'button'} … />;
```

`Slot` passes props, `data-*`, `className`, the ref and handlers to the only child: `<Button asChild><Link to="/sites/new">New site</Link></Button>` renders the router's `<a>` with the button's look. The child's own handler runs first.

### 5. Compose event handlers; the consumer can opt out

```tsx
onClick={composeEventHandlers(onClick, select)}
```

The consumer's handler runs first. If it calls `event.preventDefault()`, ours doesn't run. Prefer `onClick` for activation: it covers mouse, Enter, Space and screen readers' virtual clicks, which send no `mousedown` or `keydown`.

### 6. Expose state as attributes, style through the CSS

Set `data-state` (`open`/`closed`, `active`/`inactive`), `data-disabled`, `data-orientation` like Radix, alongside the ARIA state (`aria-selected`, `aria-expanded`). The srs-ui CSS keys on the ARIA attributes and roles, and apps can use the `data-*` ones for their own CSS. If the component needs new styles, add them to `src/css/` following the CSS rules: `:where(.srs-ui)` prefix, the BC DS guard, tokens only. The CSS tests enforce them.

### 7. Ids from `useId`, keyboard from the DOM

Pair elements (`aria-controls`, `aria-labelledby`) with ids built from `useId()`, never global counters, so server rendering stays stable. For arrow-key navigation, query the enabled items inside the container at keydown time (`querySelectorAll('[role="tab"]:not([disabled])')`) instead of registering children. That keeps parts free to be wrapped or rendered conditionally.

### 8. Export the parts as one object and by name

```tsx
export const Disclosure = {
  Root: DisclosureRoot,
  Trigger: DisclosureTrigger,
  Content: DisclosureContent,
};
```

Add them, and their `…Props` types, to [src/react/index.ts](../src/react/index.ts).

## A complete small example: Disclosure

Show/hide a section ([APG disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)). It needs no new CSS: it is a button and a region.

```tsx
import {
  createContext,
  forwardRef,
  useContext,
  useId,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
} from 'react';
import { Slot, composeEventHandlers, useControllableState } from '@bcgov/srs-ui/react';

interface DisclosureContextValue {
  contentId: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}
const DisclosureContext = createContext<DisclosureContextValue | null>(null);
const useDisclosure = (part: string) => {
  const context = useContext(DisclosureContext);
  if (!context) throw new Error(`<Disclosure.${part}> must be used inside <Disclosure.Root>.`);
  return context;
};

export interface DisclosureRootProps extends HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const Root = forwardRef<HTMLDivElement, DisclosureRootProps>(function DisclosureRoot(
  { open: openProp, defaultOpen = false, onOpenChange, ...props },
  ref,
) {
  const [open, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = `srs-disclosure${useId().replace(/:/g, '')}`;
  return (
    <DisclosureContext.Provider value={{ contentId, open, setOpen }}>
      <div ref={ref} data-state={open ? 'open' : 'closed'} {...props} />
    </DisclosureContext.Provider>
  );
});

const Trigger = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }
>(function DisclosureTrigger({ asChild = false, onClick, ...props }, ref) {
  const { contentId, open, setOpen } = useDisclosure('Trigger');
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : 'button'}
      data-variant="tertiary"
      aria-expanded={open}
      aria-controls={contentId}
      data-state={open ? 'open' : 'closed'}
      onClick={composeEventHandlers(onClick, () => setOpen(!open))}
      {...props}
    />
  );
});

const Content = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function DisclosureContent(props, ref) {
    const { contentId, open } = useDisclosure('Content');
    return (
      <div
        ref={ref}
        id={contentId}
        hidden={!open}
        data-state={open ? 'open' : 'closed'}
        {...props}
      />
    );
  },
);

export const Disclosure = { Root, Trigger, Content };
```

```tsx
<Disclosure.Root>
  <Disclosure.Trigger>Show site history</Disclosure.Trigger>
  <Disclosure.Content>…</Disclosure.Content>
</Disclosure.Root>
```

## Test checklist

Copy the structure of [test/react-components.test.tsx](../test/react-components.test.tsx):

- renders the expected roles and ARIA wiring (`aria-controls` points at the right id);
- uncontrolled: interaction changes state and calls `on…Change` once;
- controlled: follows the prop; a click without a parent update changes nothing;
- keyboard, per the APG pattern (and focus moves where it should);
- disabled items can't be activated;
- a consumer's `preventDefault()` cancels the built-in behaviour;
- `asChild` passes props, class, handlers and ref;
- parts outside `Root` throw the named error;
- `axeViolations(container)` is empty.

A visual check belongs in the playground and, later, the SRS-1840 Playwright suite. The PoC's CSS specificity bugs were found only in a real browser.
