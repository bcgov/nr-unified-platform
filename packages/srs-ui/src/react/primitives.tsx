/**
 * The building blocks of every component in `@bcgov/srs-ui/react`, in the style of Radix UI.
 * They are exported so app teams can build their own components the same way (see
 * docs/WRITING_REACT_COMPONENTS.md).
 */
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefCallback,
  type SyntheticEvent,
} from 'react';

/** Sets a value on any number of refs (callback refs and ref objects). */
export function composeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}

/**
 * Runs the consumer's handler first, then ours, unless the consumer called
 * `event.preventDefault()`. That is how a consumer opts out of built-in behaviour (Radix rule).
 */
export function composeEventHandlers<E extends SyntheticEvent>(
  theirs: ((event: E) => void) | undefined,
  ours: (event: E) => void,
) {
  return (event: E) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours(event);
  };
}

/**
 * State that is either controlled (`prop` given, the parent owns it) or uncontrolled (`defaultProp`,
 * the component owns it). `onChange` fires in both cases, only when the value changes.
 */
export function useControllableState<T>({
  prop,
  defaultProp,
  onChange,
}: {
  prop?: T;
  defaultProp: T;
  onChange?: (value: T) => void;
}): [T, (next: T) => void] {
  const [uncontrolled, setUncontrolled] = useState(defaultProp);
  const isControlled = prop !== undefined;
  const value = isControlled ? (prop as T) : uncontrolled;
  // Keep the latest callback without re-creating setValue on every render.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  const setValue = useCallback(
    (next: T) => {
      if (Object.is(next, valueRef.current)) return;
      if (!isControlled) setUncontrolled(next);
      onChangeRef.current?.(next);
    },
    [isControlled],
  );
  return [value, setValue];
}

type AnyProps = Record<string, unknown>;

function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...slotProps, ...childProps };
  for (const key of Object.keys(slotProps)) {
    const slotValue = slotProps[key];
    const childValue = childProps[key];
    if (
      /^on[A-Z]/.test(key) &&
      typeof slotValue === 'function' &&
      typeof childValue === 'function'
    ) {
      // The child's own handler runs first, as in Radix.
      merged[key] = (...args: unknown[]) => {
        (childValue as (...a: unknown[]) => void)(...args);
        (slotValue as (...a: unknown[]) => void)(...args);
      };
    } else if (key === 'className' && childValue) {
      merged[key] = `${slotValue ?? ''} ${childValue}`.trim();
    } else if (key === 'style' && childValue) {
      merged[key] = { ...(slotValue as object), ...(childValue as object) };
    } else if (childValue === undefined) {
      merged[key] = slotValue;
    }
  }
  return merged;
}

/**
 * `asChild` support: instead of rendering its own element, a component passes its props, ref and
 * handlers to its only child. `<Button asChild><Link to="/new">New site</Link></Button>` renders the
 * router's <a> with the button's data attributes and styles.
 */
export type SlotProps = HTMLAttributes<HTMLElement> & {
  children?: ReactNode;
  /** Any other prop (disabled, type, href, data-*) is passed to the child too. */
  [prop: string]: unknown;
};

export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  forwardedRef,
) {
  const child = Children.only(children);
  if (!isValidElement(child)) return null;
  const childProps = child.props as AnyProps;
  // React 18 keeps the ref on the element, not in its props.
  const childRef = (child as unknown as { ref?: Ref<HTMLElement> }).ref;
  return cloneElement(child, {
    ...mergeProps(slotProps as AnyProps, childProps),
    ref: composeRefs(forwardedRef, childRef),
  } as AnyProps);
});

/** Turns a value into a string that is safe inside an id. */
export const toIdPart = (value: string) => value.replace(/[^\w-]/g, '-');
