import type { NavItem } from '../types';

/**
 * CATS links in the second header row (proof of concept). The Applications tab itself is
 * the CATS home (All Applications). Manage opens People; it stays active on the person and
 * staff pages, which CATS links to from the People page.
 */
export const CATS_SECTIONS: readonly NavItem[] = Object.freeze([
  { id: 'manage', label: 'Manage', href: '/people', activeFor: ['/person', '/staff'] },
]);
