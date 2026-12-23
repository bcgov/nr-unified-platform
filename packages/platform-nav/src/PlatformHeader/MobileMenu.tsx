import type { ReactNode } from 'react';
import type { AppId, AppLink, NavItem, ProgramLink, RenderLink } from '../types';
import { AppNav } from './AppNav';
import { ProgramRail } from './ProgramRail';

interface MobileMenuProps {
  id: string;
  programs: ProgramLink[];
  currentProgram?: string;
  apps: AppLink[];
  currentApp: AppId;
  sections: NavItem[];
  active: NavItem | undefined;
  renderLink: RenderLink;
  onNavigate: () => void;
  /** The header's utilities, shown at the end of the menu (they are hidden in the bar below 768px). */
  utilities?: ReactNode;
}

/** The small-screen menu: programs, the apps with the current app's links, then the utilities. */
export function MobileMenu({
  id,
  programs,
  currentProgram,
  apps,
  currentApp,
  sections,
  active,
  renderLink,
  onNavigate,
  utilities,
}: MobileMenuProps) {
  return (
    <div id={id} className="srs-pnav__mobile">
      <ProgramRail programs={programs} currentProgram={currentProgram} variant="menu" />
      <AppNav
        apps={apps}
        currentApp={currentApp}
        sections={sections}
        active={active}
        renderLink={renderLink}
        variant="menu"
        label="Applications (menu)"
        onNavigate={onNavigate}
      />
      {utilities != null && <div className="srs-pnav__mobile-utilities">{utilities}</div>}
    </div>
  );
}
