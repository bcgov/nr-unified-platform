import type { NavItem } from '../types';
import { SiteRole } from './roles';

/**
 * SITE links in the second header row for staff (proof of concept). The Site Registry tab
 * itself is the SITE home: the Search page with its Map / List toggle.
 */
export const SITE_SECTIONS: readonly NavItem[] = Object.freeze([
  { id: 'sr-approvals', label: 'SR Approvals', href: '/review', requiredRoles: [SiteRole.SR] },
]);
