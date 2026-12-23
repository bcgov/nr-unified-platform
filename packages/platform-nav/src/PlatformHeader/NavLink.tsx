import type { LinkRenderProps, NavItem, RenderLink } from '../types';

export const defaultRenderLink: RenderLink = (_item, props) => <a {...props} />;

interface NavLinkProps {
  item: NavItem;
  current: boolean;
  /** `inline`: text link in the second header row. `row`: icon and label in the menu. */
  variant: 'inline' | 'row';
  renderLink: RenderLink;
  onNavigate?: () => void;
}

/** An in-app link, rendered through the app's `renderLink`. */
export function NavLink({ item, current, variant, renderLink, onNavigate }: NavLinkProps) {
  const block = variant === 'inline' ? 'srs-pnav__section' : 'srs-pnav__mobile-link';
  const props: LinkRenderProps = {
    href: item.href,
    className: current ? `${block} ${block}--active` : block,
    children: (
      <>
        {variant === 'row' && item.icon}
        <span className="srs-pnav__label">{item.label}</span>
        {item.badge != null && (
          // The leading space keeps the accessible name readable ("Cart 3", not "Cart3").
          <>
            {' '}
            <span className="srs-pnav__badge">{item.badge}</span>
          </>
        )}
      </>
    ),
  };
  if (current) props['aria-current'] = 'page';
  if (onNavigate) props.onClick = () => onNavigate();
  return <>{renderLink(item, props)}</>;
}
