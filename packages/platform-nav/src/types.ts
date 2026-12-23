import type { MouseEventHandler, ReactNode } from 'react';

/** Known SRS applications. Other ids are allowed for future platform apps. */
export type AppId = 'cats' | 'site' | (string & {});

/** A link to one of the platform applications (app switcher). Always a full page load. */
export interface AppLink {
  id: AppId;
  label: string;
  /** Absolute URL or root-relative path of the app's entry page. */
  href: string;
}

/** A section (top row) or page (sub-navigation row) inside the current app. */
export interface NavItem {
  id: string;
  label: string;
  /** Path inside the current app, as the app's router understands it (for example `/search`). */
  href: string;
  /** Pages shown in the sub-navigation row while this section is active. */
  children?: NavItem[];
  /** The item is shown only if the user has at least one of these roles. */
  requiredRoles?: string[];
  /** Extra path prefixes that make this item active (for example `/folios` also covering `/folios/12`). */
  activeFor?: string[];
  /** Optional trailing content, such as a cart count. */
  badge?: ReactNode;
}

/** Props passed to `renderLink`. Spread them onto your router's link component. */
export interface LinkRenderProps {
  href: string;
  className: string;
  /** `page` on the current page; `true` on a section whose sub-page is current. */
  'aria-current'?: 'page' | 'true';
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
}

/**
 * Renders a link inside the current app. Use it to plug in the app's router, for example
 * `(item, { href, ...props }) => <Link to={item.href} {...props} />`.
 * It must render a real `<a href>` so that middle-click and "open in new tab" keep working.
 */
export type RenderLink = (item: NavItem, props: LinkRenderProps) => ReactNode;
