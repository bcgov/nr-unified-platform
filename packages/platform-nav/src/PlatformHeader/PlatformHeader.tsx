import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppId, AppLink, NavItem, RenderLink } from '../types';
import { AppSwitcher } from './AppSwitcher';
import { MobileMenu } from './MobileMenu';
import { defaultRenderLink } from './NavLink';
import { SectionTabs } from './SectionTabs';
import { filterByRoles } from './navUtils';

export interface PlatformHeaderProps {
  /** The app this header is rendered in. */
  currentApp: AppId;
  /** Apps the user can use. With fewer than two, the switcher is replaced by the app name. */
  apps: AppLink[];
  /** The current app's sections. Items with `requiredRoles` are filtered by `userRoles`. */
  sections: NavItem[];
  /** The user's roles, as used in `requiredRoles` (for example `['internal', 'manager']`). */
  userRoles: string[];
  /**
   * The current path inside the app, as the app's router sees it (`useLocation().pathname`).
   * Defaults to `window.location.pathname`, which is wrong if the app uses a router `basename`.
   */
  activePath?: string;
  /** Renders in-app links. Defaults to a plain `<a href>`. App switcher links never use it. */
  renderLink?: RenderLink;
  /** Right-hand slot of the platform bar: account menu, cart, help, and so on. */
  utilities?: ReactNode;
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
 * Two-tier platform header: platform bar (logo, title, app switcher, utilities) and the
 * current app's section tabs, with a sub-navigation row and a small-screen menu.
 */
export function PlatformHeader({
  currentApp,
  apps,
  sections,
  userRoles,
  activePath,
  renderLink = defaultRenderLink,
  utilities,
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

  const visibleSections = useMemo(() => filterByRoles(sections, userRoles), [sections, userRoles]);
  const current = apps.find((app) => app.id === currentApp);
  const appLabel = current ? current.label : String(currentApp).toUpperCase();
  const sectionsLabel = `${appLabel} sections`;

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
        <a className="srs-pnav__brand" href={homeHref}>
          {logoSrc && <img className="srs-pnav__logo" src={logoSrc} alt={logoAlt} />}{' '}
          <span className="srs-pnav__title">{title}</span>
        </a>
        <AppSwitcher apps={apps} currentApp={currentApp} />
        {apps.length > 1 && (
          // Small screens hide the switcher (it moves into the menu) but keep the app name.
          <span className="srs-pnav__app-name-mobile" aria-hidden="true">
            {appLabel}
          </span>
        )}
        {utilities != null && <div className="srs-pnav__utilities">{utilities}</div>}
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
      {visibleSections.length > 0 && (
        <div className="srs-pnav__desktop">
          <SectionTabs
            sections={visibleSections}
            activePath={path}
            label={sectionsLabel}
            renderLink={renderLink}
          />
        </div>
      )}
      {menuOpen && (
        <MobileMenu
          id={menuId}
          apps={apps}
          currentApp={currentApp}
          sections={visibleSections}
          activePath={path}
          label={sectionsLabel}
          renderLink={renderLink}
          onNavigate={closeMenu}
        />
      )}
    </header>
  );
}
