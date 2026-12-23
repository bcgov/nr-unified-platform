import type { NavItem } from '../types';
import { CatsRole } from './roles';

/** CATS sections for internal staff. Replaces `roleBasedSideBarList.internal` in CATS `SideNav.ts`. */
export const CATS_SECTIONS: readonly NavItem[] = Object.freeze([
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  { id: 'applications', label: 'All Applications', href: '/applications' },
  {
    id: 'manage',
    label: 'Manage',
    href: '/people',
    children: [
      { id: 'people', label: 'People', href: '/people', activeFor: ['/person'] },
      { id: 'staff', label: 'Staff', href: '/staff', requiredRoles: [CatsRole.MANAGER] },
    ],
  },
]);
