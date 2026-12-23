import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppId, AppLink, NavItem, ProgramLink, RenderLink } from '../types';
import { AppNav } from './AppNav';
import { MobileMenu } from './MobileMenu';
import { defaultRenderLink } from './NavLink';
import {
  findActive,
  isOwnLink,
  visibleApps,
  visibleSections as filterSections,
  withoutNotImplemented,
} from './navUtils';

export interface PlatformHeaderProps {
  /** The app this header is rendered in. */
  currentApp: AppId;
  /** SRS apps the user can use, shown in the second row (Site Registry | Applications | …). */
  apps: AppLink[];
  /**
   * App links, each shown right after its own app's tab (in the menu, under it), whichever app
   * is current (`resolvePlatformNav().sections` gives every app's links). The current app's links go through
   * `renderLink` and are filtered by `requiredRoles`; links with another `app` are plain links.
   */
  sections: NavItem[];
  /** The user's roles, as used in `requiredRoles` (for example `['internal', 'sr']`). */
  userRoles: string[];
  /** Program areas for the left rail (and the small-screen menu). Hidden with fewer than two. */
  programs?: ProgramLink[];
  currentProgram?: string;
  /**
   * The current path inside the app, as the app's router sees it (`useLocation().pathname`).
   * Defaults to `window.location.pathname`, which is wrong if the app uses a router `basename`.
   */
  activePath?: string;
  /** Renders in-app links. Defaults to a plain `<a href>`. App and program links never use it. */
  renderLink?: RenderLink;
  /**
   * Right end of the top bar: the design's search, reports, settings, help and app-menu icons.
   * Below 768px they move to the end of the menu. Only one copy is shown at a time, but while the
   * menu is open both are mounted, so keep their state outside (for example in a context).
   */
  utilities?: ReactNode;
  /**
   * Right of the utilities: the user's avatar and Log in / Log out menu (`<UserMenu>`).
   * Below 768px it moves to the end of the menu, where `UserMenu` shows its items inline.
   */
  account?: ReactNode;
  /**
   * Show apps and links marked `notImplemented` (not built yet). On by default, as in the
   * design; turn it off, for example from an env flag, to hide them in production.
   */
  showNotImplemented?: boolean;
  /** Platform title. */
  title?: string;
  /** Logo image URL. The apps already ship the BC logo; pass its URL here. */
  logoSrc?: string;
  logoAlt?: string;
  /** Target of the logo and title link. */
  homeHref?: string;
  className?: string;
}

function defaultPath(): string | undefined {
  return typeof window !== 'undefined' ? window.location.pathname : undefined;
}

/**
 * Platform header: a top bar (logo, title, utilities) and a second row with each SRS app
 * followed by its links (Site Registry | SR Approvals | Applications | Manage | Billing | …). Below 768px the
 * second row and the programs move into a menu.
 */
export function PlatformHeader({
  currentApp,
  apps,
  sections,
  userRoles,
  programs = [],
  currentProgram,
  activePath,
  renderLink = defaultRenderLink,
  utilities,
  account,
  showNotImplemented = true,
  title = 'Environmental Protection Platform',
  logoSrc,
  logoAlt = 'Government of British Columbia',
  homeHref = '/',
  className,
}: PlatformHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const path = activePath ?? defaultPath();

  const shownApps = useMemo(
    () => visibleApps(apps, currentApp, showNotImplemented),
    [apps, currentApp, showNotImplemented],
  );
  const visibleSections = useMemo(
    () =>
      filterSections(withoutNotImplemented(sections, showNotImplemented), currentApp, userRoles),
    [sections, currentApp, userRoles, showNotImplemented],
  );
  // Only the current app's links can be the current page.
  const active = useMemo(
    () =>
      findActive(
        visibleSections.filter((item) => isOwnLink(item, currentApp)),
        path,
      ),
    [visibleSections, currentApp, path],
  );
  const current = apps.find((app) => app.id === currentApp);
  const appLabel = current ? current.label : String(currentApp).toUpperCase();

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className={className ? `srs-pnav ${className}` : 'srs-pnav'} data-app={currentApp}>
      <div className="srs-pnav__bar">
        <div className="srs-pnav__inner">
          <a className="srs-pnav__brand" href={homeHref}>
            {logoSrc && <img className="srs-pnav__logo" src={logoSrc} alt={logoAlt} />}{' '}
            <span className="srs-pnav__title">{title}</span>
          </a>
          <span className="srs-pnav__app-name-mobile" aria-hidden="true">
            {appLabel}
          </span>
          <div className="srs-pnav__actions">
            {utilities != null && <div className="srs-pnav__utilities">{utilities}</div>}
            {account != null && <div className="srs-pnav__account">{account}</div>}
            <button
              ref={menuButton}
              type="button"
              className="srs-pnav__menu-button"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="srs-pnav__menu-icon" aria-hidden="true" />
              <span className="srs-pnav__visually-hidden">Menu</span>
            </button>
          </div>
        </div>
      </div>
      {shownApps.length > 0 && (
        <div className="srs-pnav__subheader">
          <div className="srs-pnav__inner">
            <AppNav
              apps={shownApps}
              currentApp={currentApp}
              sections={visibleSections}
              active={active}
              renderLink={renderLink}
            />
          </div>
        </div>
      )}
      {menuOpen && (
        <MobileMenu
          id={menuId}
          programs={programs}
          currentProgram={currentProgram}
          apps={shownApps}
          currentApp={currentApp}
          sections={visibleSections}
          active={active}
          renderLink={renderLink}
          onNavigate={closeMenu}
          utilities={utilities}
          account={account}
        />
      )}
    </header>
  );
}
