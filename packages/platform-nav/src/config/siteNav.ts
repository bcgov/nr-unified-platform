import type { NavItem } from '../types';
import { SiteRole } from './roles';

const dashboard: NavItem = { id: 'dashboard', label: 'Dashboard', href: '/dashboard' };

/** Search with a Text | Map sub-navigation. Both views keep their own URLs. */
const search: NavItem = {
  id: 'search',
  label: 'Search',
  href: '/search',
  children: [
    { id: 'search-text', label: 'Text', href: '/search' },
    { id: 'search-map', label: 'Map', href: '/map' },
  ],
};

/**
 * SITE sections per primary role. Mirrors `roleBasedSideBarList` in SITE `SideNav.ts`, so that
 * external (client) and public users keep the items they have today.
 */
export const SITE_SECTIONS: Readonly<Record<SiteRole, readonly NavItem[]>> = Object.freeze({
  internal: [
    dashboard,
    search,
    { id: 'sr-approvals', label: 'SR Approvals', href: '/review', requiredRoles: [SiteRole.SR] },
  ],
  sr: [
    dashboard,
    search,
    { id: 'sr-approvals', label: 'SR Approvals', href: '/review', requiredRoles: [SiteRole.SR] },
  ],
  client: [
    dashboard,
    search,
    { id: 'folios', label: 'Folios', href: '/folios' },
    { id: 'site-details', label: 'Site Details', href: '/site-details' },
    { id: 'cart', label: 'Cart', href: '/site/cart' },
  ],
  public: [search],
});
