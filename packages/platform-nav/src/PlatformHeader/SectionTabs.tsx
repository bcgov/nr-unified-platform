import type { NavItem, RenderLink } from '../types';
import { NavLink, type Current } from './NavLink';
import { findActive } from './navUtils';

interface SectionTabsProps {
  sections: NavItem[];
  activePath: string | undefined;
  label: string;
  renderLink: RenderLink;
}

/** The section row, plus a sub-navigation row for the active section's pages. */
export function SectionTabs({ sections, activePath, label, renderLink }: SectionTabsProps) {
  const active = findActive(sections, activePath);
  const subItems = active?.children ?? [];
  const activeSub = findActive(subItems, activePath);
  const sectionCurrent = (section: NavItem): Current =>
    section !== active ? false : activeSub ? 'section' : 'page';

  return (
    <>
      <nav className="srs-pnav__sections" aria-label={label}>
        <ul className="srs-pnav__list">
          {sections.map((section) => (
            <li key={section.id} className="srs-pnav__section-item">
              <NavLink
                item={section}
                current={sectionCurrent(section)}
                className="srs-pnav__section"
                renderLink={renderLink}
              />
            </li>
          ))}
        </ul>
      </nav>
      {active && subItems.length > 0 && (
        <nav className="srs-pnav__subnav" aria-label={`${active.label} pages`}>
          <ul className="srs-pnav__list">
            {subItems.map((item) => (
              <li key={item.id} className="srs-pnav__subnav-item">
                <NavLink
                  item={item}
                  current={item === activeSub ? 'page' : false}
                  className="srs-pnav__subnav-link"
                  renderLink={renderLink}
                />
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
