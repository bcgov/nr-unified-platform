import { forwardRef, type HTMLAttributes } from 'react';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  /** Default `info`. */
  variant?: 'info' | 'success' | 'warning' | 'danger';
  /**
   * `true` renders role="alert", which interrupts screen readers: only for errors the user must
   * act on now. Default: role="status".
   */
  urgent?: boolean;
}

/** An inline message in the page flow. Styled by `@bcgov/srs-ui/css` through role and data-variant. */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { variant = 'info', urgent = false, ...props },
  ref,
) {
  return <div ref={ref} role={urgent ? 'alert' : 'status'} data-variant={variant} {...props} />;
});
