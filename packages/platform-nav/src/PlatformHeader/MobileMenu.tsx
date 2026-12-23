import { useMemo, type ReactNode } from 'react';
import type { AppId, AppLink, NavItem, ProgramLink, RenderLink } from '../types';
import { AppNav } from './AppNav';
import { MenuPlacementContext } from './menuContext';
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
  /** The header's account slot (usually `UserMenu`), shown last, with its items inline. */
  account?: ReactNode;
}

/** The small-screen menu: programs, the apps with the current app's links, the utilities, then the account. */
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
  account,
}: MobileMenuProps) {
  const placement = useMemo(() => ({ inMenu: true, closeMenu: onNavigate }), [onNavigate]);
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
      {account != null && (
        <div className="srs-pnav__mobile-account">
          <MenuPlacementContext.Provider value={placement}>{account}</MenuPlacementContext.Provider>
        </div>
      )}
    </div>
  );
}
