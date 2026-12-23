import type { AppId, AppLink, NavItem, RenderLink } from '../types';
import { isOwnLink } from './navUtils';
import { defaultRenderLink, NavLink } from './NavLink';

interface AppNavProps {
  apps: AppLink[];
  currentApp: AppId;
  /** The apps' links. Each is shown right after its own app's tab, whichever app is current. */
  sections: NavItem[];
  active: NavItem | undefined;
  renderLink: RenderLink;
  /** `row`: the second header row. `menu`: stacked, in the small-screen menu. */
  variant?: 'row' | 'menu';
  onNavigate?: () => void;
}

/**
 * The second header row: each SRS app followed by its own links, the same whichever app is
 * current: "Site Registry · SR Approvals | Applications · Manage | Billing | My Work".
 * Links of an app that is not shown are left out.
 * App tabs and other apps' links are plain `<a href>` (full page load); the current app's links
 * go through `renderLink`. Each app's links are a list nested in the app's list item, so screen
 * readers announce them as part of that app.
 */
export function AppNav({
  apps,
  currentApp,
  sections,
  active,
  renderLink,
  variant = 'row',
  onNavigate,
}: AppNavProps) {
  if (apps.length === 0) return null;
  const isMenu = variant === 'menu';

  return (
    <nav
      className={isMenu ? 'srs-pnav__mobile-apps' : 'srs-pnav__apps'}
      aria-label={isMenu ? 'Applications (menu)' : 'Applications'}
    >
      <ul className="srs-pnav__list srs-pnav__app-list">
        {apps.map((app) => {
          const isCurrent = app.id === currentApp;
          // A link without `app` belongs to the current app.
          const links = sections.filter((item) => (item.app ?? currentApp) === app.id);
          let className = 'srs-pnav__app';
          if (isCurrent) className += ' srs-pnav__app--current';
          // While one of its links is the current page, the app tab is not the page itself.
          if (isCurrent && active) className += ' srs-pnav__app--section-active';
          return (
            <li key={app.id} className="srs-pnav__app-item">
              <a
                href={app.href}
                className={className}
                aria-current={isCurrent ? 'true' : undefined}
              >
                {app.label}
              </a>
              {links.length > 0 && (
                <ul className="srs-pnav__list srs-pnav__app-sections">
                  {links.map((item) => (
                    <li key={item.id}>
                      <NavLink
                        item={item}
                        current={item === active}
                        variant={isMenu ? 'row' : 'inline'}
                        // Another app's link is a full page load, never through this app's router.
                        renderLink={isOwnLink(item, currentApp) ? renderLink : defaultRenderLink}
                        onNavigate={onNavigate}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
