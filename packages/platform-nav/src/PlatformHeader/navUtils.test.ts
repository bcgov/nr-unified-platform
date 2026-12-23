import type { NavItem } from '../types';
import { filterByRoles, findActive } from './navUtils';

const items: NavItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  {
    id: 'search',
    label: 'Search',
    href: '/search',
    children: [
      { id: 'text', label: 'Text', href: '/search' },
      { id: 'map', label: 'Map', href: '/map' },
    ],
  },
  { id: 'folios', label: 'Folios', href: '/folio-list', activeFor: ['/folios'] },
  {
    id: 'manage',
    label: 'Manage',
    href: '/people',
    children: [
      { id: 'people', label: 'People', href: '/people' },
      { id: 'staff', label: 'Staff', href: '/staff', requiredRoles: ['manager'] },
    ],
  },
  {
    id: 'sr',
    label: 'SR',
    href: '/review',
    children: [{ id: 'approvals', label: 'SR Approvals', href: '/review', requiredRoles: ['sr'] }],
  },
];

describe('findActive', () => {
  it.each([
    ['/', 'home'],
    ['/dashboard', 'dashboard'],
    ['/dashboard/', 'dashboard'],
    ['/dashboard/site/create', 'dashboard'],
    ['/search', 'search'],
    ['/search/site/details/12', 'search'],
    ['/map', 'search'],
    ['/map/12?zoom=4#x', 'search'],
    ['/folios/7', 'folios'],
    ['/staff', 'manage'],
  ])('%s → %s', (path, id) => {
    expect(findActive(items, path)?.id).toBe(id);
  });

  it.each(['/mapping', '/dashboards', '/unknown', ''])('%s matches nothing', (path) => {
    expect(findActive(items, path)).toBeUndefined();
  });

  it('returns undefined when there is no path', () => {
    expect(findActive(items, undefined)).toBeUndefined();
  });
});

describe('filterByRoles', () => {
  const ids = (list: NavItem[]) =>
    list.map((i) => (i.children ? `${i.id}[${i.children.map((c) => c.id).join(',')}]` : i.id));

  it('drops items whose required roles the user lacks, and empty parents', () => {
    expect(ids(filterByRoles(items, []))).toEqual([
      'home',
      'dashboard',
      'search[text,map]',
      'folios',
      'manage[people]',
    ]);
  });

  it('keeps items for users with any of the required roles', () => {
    expect(ids(filterByRoles(items, ['manager', 'sr']))).toEqual([
      'home',
      'dashboard',
      'search[text,map]',
      'folios',
      'manage[people,staff]',
      'sr[approvals]',
    ]);
  });

  it('does not mutate the input', () => {
    const before = JSON.stringify(items);
    filterByRoles(items, []);
    expect(JSON.stringify(items)).toBe(before);
  });
});
