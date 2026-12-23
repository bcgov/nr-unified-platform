import type { AppId, AppLink, NavItem, RenderLink } from '../types';
import { isOwnLink } from './navUtils';
import { defaultRenderLink, NavLink } from './NavLink';

interface AppNavProps {
  apps: AppLink[];
  currentApp: AppId;
  /** The apps' links, shown after all the apps whichever app is current. */
  sections: NavItem[];
  active: NavItem | undefined;
  renderLink: RenderLink;
  /** `row`: the second header row. `menu`: stacked, in the small-screen menu. */
  variant?: 'row' | 'menu';
  onNavigate?: () => void;
}

/**
 * The second header row: the SRS apps (Site Registry | Applications | …), then the links of
 * every app the user can use, in the same place whichever app is current:
 * "Site Registry | Applications | Billing | My Work ‖ SR Approvals | Manage".
 * App tabs and other apps' links are plain `<a href>` (full page load); the current app's links
 * go through `renderLink`. Apps and links are two landmarks, so screen readers can tell them apart.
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
  const suffix = isMenu ? ' (menu)' : '';

  return (
    <div className={isMenu ? 'srs-pnav__mobile-second-row' : 'srs-pnav__second-row'}>
      <nav
        className={isMenu ? 'srs-pnav__mobile-apps' : 'srs-pnav__apps'}
        aria-label={`Applications${suffix}`}
      >
        <ul className="srs-pnav__list srs-pnav__app-list">
          {apps.map((app) => {
            const isCurrent = app.id === currentApp;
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
              </li>
            );
          })}
        </ul>
      </nav>
      {sections.length > 0 && (
        <nav
          className={isMenu ? 'srs-pnav__mobile-sections' : 'srs-pnav__sections'}
          aria-label={`Sections${suffix}`}
        >
          <ul className="srs-pnav__list srs-pnav__app-sections">
            {sections.map((item) => (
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
        </nav>
      )}
    </div>
  );
}
