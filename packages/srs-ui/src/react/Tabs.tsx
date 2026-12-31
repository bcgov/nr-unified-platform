/**
 * Tabs, as a Radix-style compound component. This file is the reference example for writing
 * components in `@bcgov/srs-ui/react`; docs/WRITING_REACT_COMPONENTS.md walks through it.
 *
 * ```tsx
 * <Tabs.Root defaultValue="summary" onValueChange={setTab}>
 *   <Tabs.List aria-label="Site details">
 *     <Tabs.Trigger value="summary">Summary</Tabs.Trigger>
 *     <Tabs.Trigger value="participants">Participants</Tabs.Trigger>
 *   </Tabs.List>
 *   <Tabs.Content value="summary">…</Tabs.Content>
 *   <Tabs.Content value="participants">…</Tabs.Content>
 * </Tabs.Root>
 * ```
 *
 * It renders the same markup as the `<srs-tabs>` custom element (role="tablist", "tab",
 * "tabpanel"), so the same CSS styles both. React apps use this; non-React pages use the element.
 */
import {
  createContext,
  forwardRef,
  useContext,
  useId,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { Slot, composeEventHandlers, toIdPart, useControllableState } from './primitives';

// 1. One context, created by Root, read by the parts. Parts throw outside a Root.
interface TabsContextValue {
  baseId: string;
  value: string;
  onValueChange: (value: string) => void;
  activationMode: 'automatic' | 'manual';
  orientation: 'horizontal' | 'vertical';
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(part: string) {
  const context = useContext(TabsContext);
  if (!context) throw new Error(`<Tabs.${part}> must be used inside <Tabs.Root>.`);
  return context;
}

const triggerId = (baseId: string, value: string) => `${baseId}-trigger-${toIdPart(value)}`;
const contentId = (baseId: string, value: string) => `${baseId}-content-${toIdPart(value)}`;

// 2. Root: owns the state (controlled or uncontrolled) and renders a plain <div>.
export interface TabsRootProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'dir'
> {
  /** Controlled: the selected tab. Pair with onValueChange. */
  value?: string;
  /** Uncontrolled: the tab selected at first. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** `automatic` (default) selects on focus; `manual` waits for Enter/Space or a click. */
  activationMode?: 'automatic' | 'manual';
  orientation?: 'horizontal' | 'vertical';
}

export const TabsRoot = forwardRef<HTMLDivElement, TabsRootProps>(function TabsRoot(
  {
    value: valueProp,
    defaultValue,
    onValueChange,
    activationMode = 'automatic',
    orientation = 'horizontal',
    ...props
  },
  ref,
) {
  const baseId = `srs-tabs${useId().replace(/:/g, '')}`;
  const [value, setValue] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue ?? '',
    onChange: onValueChange,
  });
  return (
    <TabsContext.Provider
      value={{ baseId, value, onValueChange: setValue, activationMode, orientation }}
    >
      <div ref={ref} data-orientation={orientation} {...props} />
    </TabsContext.Provider>
  );
});

// 3. List: the role="tablist" container; owns keyboard navigation between triggers.
export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  /** Wrap from the last tab to the first with the arrow keys. Default true. */
  loop?: boolean;
}

export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
  { loop = true, onKeyDown, ...props },
  ref,
) {
  const { orientation } = useTabsContext('List');
  const [prevKey, nextKey] =
    orientation === 'horizontal' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Enabled triggers of this list only, in DOM order. Querying the DOM keeps triggers free to
    // be wrapped or rendered conditionally, with no registration step.
    const triggers = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])'),
    );
    const index = triggers.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    const last = triggers.length - 1;
    let next = -1;
    if (event.key === nextKey) next = index === last ? (loop ? 0 : last) : index + 1;
    else if (event.key === prevKey) next = index === 0 ? (loop ? last : 0) : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next < 0) return;
    event.preventDefault();
    // Focus moves; in automatic mode the trigger's onFocus selects it.
    triggers[next].focus();
  };

  return (
    <div
      ref={ref}
      role="tablist"
      aria-orientation={orientation}
      data-orientation={orientation}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      {...props}
    />
  );
});

// 4. Trigger: a native <button role="tab">; asChild renders a custom element instead.
export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  asChild?: boolean;
}

export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { value, asChild = false, disabled, onFocus, onClick, ...props },
  ref,
) {
  const context = useTabsContext('Trigger');
  const selected = context.value === value;
  const select = () => {
    if (!disabled) context.onValueChange(value);
  };
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : 'button'}
      role="tab"
      id={triggerId(context.baseId, value)}
      aria-selected={selected}
      aria-controls={contentId(context.baseId, value)}
      // Roving tabindex: only the selected tab is in the page's Tab order.
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      data-state={selected ? 'active' : 'inactive'}
      data-disabled={disabled ? '' : undefined}
      data-orientation={context.orientation}
      // 5. Consumer handlers run first and can cancel ours with event.preventDefault().
      // A native click covers mouse, Enter, Space and screen readers' virtual clicks (which send
      // no mousedown or keydown), so it is the one place that selects on activation.
      onClick={composeEventHandlers(onClick, select)}
      onFocus={composeEventHandlers(onFocus, () => {
        if (context.activationMode === 'automatic' && !selected) select();
      })}
      {...props}
    />
  );
});

// 6. Content: role="tabpanel", unmounted when inactive unless forceMount (then hidden).
export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  /** Keep the panel mounted while inactive (state kept, hidden attribute set). */
  forceMount?: boolean;
}

export const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(function TabsContent(
  { value, forceMount = false, ...props },
  ref,
) {
  const context = useTabsContext('Content');
  const selected = context.value === value;
  if (!selected && !forceMount) return null;
  return (
    <div
      ref={ref}
      role="tabpanel"
      id={contentId(context.baseId, value)}
      aria-labelledby={triggerId(context.baseId, value)}
      hidden={!selected}
      // Panels without focusable content must be reachable with Tab (APG).
      tabIndex={0}
      data-state={selected ? 'active' : 'inactive'}
      data-orientation={context.orientation}
      {...props}
    />
  );
});

/** `<Tabs.Root>`, `<Tabs.List>`, `<Tabs.Trigger>`, `<Tabs.Content>`. */
export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
};
