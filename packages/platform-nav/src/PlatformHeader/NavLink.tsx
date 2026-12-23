import type { MouseEventHandler } from 'react';
import type { LinkRenderProps, NavItem, RenderLink } from '../types';

export const defaultRenderLink: RenderLink = (_item, props) => <a {...props} />;

/** `page`: this is the current page. `section`: one of its sub-pages is current. */
export type Current = 'page' | 'section' | false;

interface NavLinkProps {
  item: NavItem;
  current: Current;
  className: string;
  renderLink: RenderLink;
  onNavigate?: MouseEventHandler<HTMLAnchorElement>;
}

/** An in-app link, rendered through the app's `renderLink`. */
export function NavLink({ item, current, className, renderLink, onNavigate }: NavLinkProps) {
  const props: LinkRenderProps = {
    href: item.href,
    // The first class is the BEM block for the active modifier: `a b` → `a b a--active`.
    className: current ? `${className} ${className.split(' ')[0]}--active` : className,
    children: (
      <>
        <span className="srs-pnav__label">{item.label}</span>
        {/* The space keeps the accessible name readable ("Cart 3", not "Cart3"). */}
        {item.badge != null && (
          <>
            {' '}
            <span className="srs-pnav__badge">{item.badge}</span>
          </>
        )}
      </>
    ),
  };
  if (current === 'page') props['aria-current'] = 'page';
  if (current === 'section') props['aria-current'] = 'true';
  if (onNavigate) props.onClick = onNavigate;
  return <>{renderLink(item, props)}</>;
}
