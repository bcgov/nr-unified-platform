import type { AppId, AppLink, NavItem, RenderLink } from '../types';
import { NavLink } from './NavLink';

interface AppNavProps {
  apps: AppLink[];
  currentApp: AppId;
  /** The current app's links, shown straight after its tab. */
  sections: NavItem[];
  active: NavItem | undefined;
  renderLink: RenderLink;
  /** `row`: the second header row. `menu`: stacked, in the small-screen menu. */
  variant?: 'row' | 'menu';
  label?: string;
  onNavigate?: () => void;
}

/**
 * The SRS apps (Site Registry | Applications | …), with the current app's own links inline
 * after its tab: "Site Registry · SR Approvals | Applications | Billing". App links are plain
 * `<a href>` (full page load); the current app's links go through `renderLink`.
 */
export function AppNav({
  apps,
  currentApp,
  sections,
  active,
  renderLink,
  variant = 'row',
  label = 'Applications',
  onNavigate,
}: AppNavProps) {
  if (apps.length === 0) return null;
  const isMenu = variant === 'menu';

  return (
    <nav className={isMenu ? 'srs-pnav__mobile-apps' : 'srs-pnav__apps'} aria-label={label}>
      <ul className="srs-pnav__list srs-pnav__app-list">
        {apps.map((app) => {
          const isCurrent = app.id === currentApp;
          return (
            <li key={app.id} className="srs-pnav__app-item">
              <a
                href={app.href}
                className={isCurrent ? 'srs-pnav__app srs-pnav__app--current' : 'srs-pnav__app'}
                aria-current={isCurrent ? 'true' : undefined}
              >
                {app.label}
              </a>
              {isCurrent && sections.length > 0 && (
                <ul className="srs-pnav__app-sections">
                  {sections.map((item) => (
                    <li key={item.id}>
                      <NavLink
                        item={item}
                        current={item === active}
                        variant={isMenu ? 'row' : 'inline'}
                        renderLink={renderLink}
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
