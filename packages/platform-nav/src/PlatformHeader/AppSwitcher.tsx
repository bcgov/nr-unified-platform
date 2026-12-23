import type { AppId, AppLink } from '../types';

interface AppSwitcherProps {
  apps: AppLink[];
  currentApp: AppId;
  className?: string;
  label?: string;
}

/**
 * Shows "SITE | CATS" links when the user can use more than one app, or the current
 * app's name when they can use only one. App links are plain `<a href>` (full page load).
 */
export function AppSwitcher({
  apps,
  currentApp,
  className = 'srs-pnav__apps',
  label = 'Applications',
}: AppSwitcherProps) {
  const current = apps.find((app) => app.id === currentApp);
  const currentLabel = current ? current.label : String(currentApp).toUpperCase();

  if (apps.length < 2) {
    return (
      <span className={`${className} ${className}--single`} data-testid="srs-pnav-current-app">
        {currentLabel}
      </span>
    );
  }

  return (
    <nav className={className} aria-label={label}>
      <ul className="srs-pnav__list">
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
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
