import type { AppId, AppLink, NavItem, RenderLink } from '../types';
import { AppSwitcher } from './AppSwitcher';
import { NavLink, type Current } from './NavLink';
import { findActive } from './navUtils';

interface MobileMenuProps {
  id: string;
  apps: AppLink[];
  currentApp: AppId;
  sections: NavItem[];
  activePath: string | undefined;
  label: string;
  renderLink: RenderLink;
  onNavigate: () => void;
}

/** The small-screen menu panel: app switcher, then every section with its pages. */
export function MobileMenu({
  id,
  apps,
  currentApp,
  sections,
  activePath,
  label,
  renderLink,
  onNavigate,
}: MobileMenuProps) {
  const active = findActive(sections, activePath);
  const activeSub = active ? findActive(active.children ?? [], activePath) : undefined;
  const sectionCurrent = (section: NavItem): Current =>
    section !== active ? false : activeSub ? 'section' : 'page';

  return (
    <div id={id} className="srs-pnav__mobile">
      {apps.length > 1 && (
        <AppSwitcher
          apps={apps}
          currentApp={currentApp}
          className="srs-pnav__mobile-apps"
          label="Applications (menu)"
        />
      )}
      <nav aria-label={`${label} (menu)`}>
        <ul className="srs-pnav__mobile-list">
          {sections.map((section) => (
            <li key={section.id}>
              <NavLink
                item={section}
                current={sectionCurrent(section)}
                className="srs-pnav__mobile-link"
                renderLink={renderLink}
                onNavigate={onNavigate}
              />
              {section.children && section.children.length > 0 && (
                <ul className="srs-pnav__mobile-sublist">
                  {section.children.map((child) => (
                    <li key={child.id}>
                      <NavLink
                        item={child}
                        current={child === activeSub ? 'page' : false}
                        className="srs-pnav__mobile-link srs-pnav__mobile-link--child"
                        renderLink={renderLink}
                        onNavigate={onNavigate}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
