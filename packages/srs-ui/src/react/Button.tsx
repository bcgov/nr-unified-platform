import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from './primitives';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Default `primary`. */
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger';
  size?: 'medium' | 'small';
  /** Render the only child (a router link, an <a>) with the button's props instead of a <button>. */
  asChild?: boolean;
}

/**
 * The srs-ui button. All styling comes from `@bcgov/srs-ui/css` through `data-variant` and
 * `data-size`: no class names, no CSS-in-JS. Renders a native <button>, `type="button"` by default.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'medium', asChild = false, type, ...props },
  ref,
) {
  const dataProps = {
    'data-variant': variant,
    'data-size': size === 'small' ? 'small' : undefined,
  };
  if (asChild) return <Slot ref={ref} {...dataProps} {...props} />;
  return <button ref={ref} type={type ?? 'button'} {...dataProps} {...props} />;
});
