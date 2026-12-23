import type { MouseEventHandler, ReactNode } from 'react';

/** Known SRS applications. Other ids are allowed for future platform apps. */
export type AppId = 'cats' | 'site' | (string & {});

/** A link to one of the SRS applications (subheader). Always a full page load. */
export interface AppLink {
  id: AppId;
  label: string;
  /** Absolute URL or root-relative path of the app's entry page. */
  href: string;
  /** Never shown. The current app is always shown. */
  hidden?: boolean;
  /** Not built yet: hidden unless the header's `showNotImplemented` is on. */
  notImplemented?: boolean;
}

/** A program area in the left rail (for example SRS). Always a full page load. */
export interface ProgramLink {
  id: string;
  /** Full name, used as the accessible name and tooltip (for example "Site Remediation Services"). */
  label: string;
  href: string;
  /** 40px icon image URL. */
  iconSrc?: string;
  /** Or an icon element. Without either, the id is shown in capitals (for example "SRS"). */
  icon?: ReactNode;
}

/**
 * A link to a section of the current app, shown in the second header row after the apps
 * (for example SR Approvals in Site Registry).
 */
export interface NavItem {
  id: string;
  label: string;
  /** Optional icon, shown before the label in the small-screen menu. */
  icon?: ReactNode;
  /** Path inside the current app, as the app's router understands it (for example `/search`). */
  href: string;
  /** Sub-pages. Only used for role filtering and active matching; not shown as links. */
  children?: NavItem[];
  /** The item is shown only if the user has at least one of these roles. */
  requiredRoles?: string[];
  /** Extra path prefixes that make this item active (for example `/folios` also covering `/folios/12`). */
  activeFor?: string[];
  /** Optional count or marker, such as the number of items in the cart. */
  badge?: ReactNode;
  /** Never shown. */
  hidden?: boolean;
  /** Not built yet: hidden unless the header's `showNotImplemented` is on. */
  notImplemented?: boolean;
}

/** Props passed to `renderLink`. Spread them onto your router's link component. */
export interface LinkRenderProps {
  href: string;
  className: string;
  'aria-current'?: 'page';
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
}

/**
 * Renders a link inside the current app. Use it to plug in the app's router, for example
 * `(item, { href, ...props }) => <Link to={item.href} {...props} />`.
 * It must render a real `<a href>` so that middle-click and "open in new tab" keep working.
 */
export type RenderLink = (item: NavItem, props: LinkRenderProps) => ReactNode;
