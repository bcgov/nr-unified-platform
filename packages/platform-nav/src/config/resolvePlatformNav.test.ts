import type { NavItem } from '../types';
import { resolvePlatformNav, type PlatformAppId } from './resolvePlatformNav';
import { mergeRoleConfig, normalizeTokenRoles } from './roles';

const urls = { cats: 'https://epp.example/cats/', site: 'https://epp.example/site/' };
const roleConfig = { catsManager: 'cats-cssa-manager' };

const CATS_INTERNAL = 'cats-internal-user';
const CATS_MANAGER = 'cats-cssa-manager';
const SITE_INTERNAL = 'site-internal-user';
const SITE_SR = 'site-site-registrar';
const SITE_CLIENT = 'site-external-user';

/** Flattens sections to `Label` / `Parent > Child` strings for readable expectations. */
function labels(sections: NavItem[]): string[] {
  return sections.flatMap((s) =>
    s.children ? s.children.map((c) => `${s.label} > ${c.label}`) : [s.label],
  );
}

interface Case {
  name: string;
  currentApp: PlatformAppId;
  tokenRoles: unknown;
  identityProvider?: string;
  apps: string[];
  sections: string[];
  userRoles: string[];
  primaryRole: string;
  hasAccess: boolean;
}

const CATS_STAFF = ['Dashboard', 'All Applications', 'Manage > People'];
const CATS_MANAGER_MENU = ['Dashboard', 'All Applications', 'Manage > People', 'Manage > Staff'];
const SITE_STAFF = ['Dashboard', 'Search > Text', 'Search > Map'];
const SITE_SR_MENU = [...SITE_STAFF, 'SR Approvals'];
const SITE_CLIENT_MENU = [
  'Dashboard',
  'Search > Text',
  'Search > Map',
  'Folios',
  'Site Details',
  'Cart',
];
const SITE_PUBLIC_MENU = ['Search > Text', 'Search > Map'];

const cases: Case[] = [
  // CATS
  {
    name: 'CATS-only staff in CATS',
    currentApp: 'cats',
    tokenRoles: [CATS_INTERNAL],
    apps: ['cats'],
    sections: CATS_STAFF,
    userRoles: ['internal'],
    primaryRole: 'internal',
    hasAccess: true,
  },
  {
    name: 'CATS manager in CATS',
    currentApp: 'cats',
    tokenRoles: [CATS_INTERNAL, CATS_MANAGER],
    apps: ['cats'],
    sections: CATS_MANAGER_MENU,
    userRoles: ['internal', 'manager'],
    primaryRole: 'internal',
    hasAccess: true,
  },
  {
    name: 'staff with both apps, in CATS',
    currentApp: 'cats',
    tokenRoles: [CATS_INTERNAL, SITE_INTERNAL],
    apps: ['site', 'cats'],
    sections: CATS_STAFF,
    userRoles: ['internal'],
    primaryRole: 'internal',
    hasAccess: true,
  },
  {
    name: 'SITE-only staff opening CATS',
    currentApp: 'cats',
    tokenRoles: [SITE_INTERNAL],
    apps: ['site', 'cats'],
    sections: [],
    userRoles: [],
    primaryRole: 'not-logged-in',
    hasAccess: false,
  },
  {
    name: 'BCeID user in CATS',
    currentApp: 'cats',
    tokenRoles: [],
    identityProvider: 'bceid',
    apps: ['cats'],
    sections: [],
    userRoles: ['external'],
    primaryRole: 'not-logged-in',
    hasAccess: false,
  },
  {
    name: 'no roles in CATS',
    currentApp: 'cats',
    tokenRoles: undefined,
    apps: ['cats'],
    sections: [],
    userRoles: [],
    primaryRole: 'not-logged-in',
    hasAccess: false,
  },
  // SITE
  {
    name: 'SITE-only staff in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_INTERNAL],
    apps: ['site'],
    sections: SITE_STAFF,
    userRoles: ['internal'],
    primaryRole: 'internal',
    hasAccess: true,
  },
  {
    name: 'site registrar in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_SR],
    apps: ['site'],
    sections: SITE_SR_MENU,
    userRoles: ['sr'],
    primaryRole: 'sr',
    hasAccess: true,
  },
  {
    name: 'site registrar who is also internal',
    currentApp: 'site',
    tokenRoles: [SITE_INTERNAL, SITE_SR],
    apps: ['site'],
    sections: SITE_SR_MENU,
    userRoles: ['sr', 'internal'],
    primaryRole: 'sr',
    hasAccess: true,
  },
  {
    name: 'staff with both apps, in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_SR, CATS_INTERNAL, CATS_MANAGER],
    apps: ['site', 'cats'],
    sections: SITE_SR_MENU,
    userRoles: ['sr'],
    primaryRole: 'sr',
    hasAccess: true,
  },
  {
    name: 'CATS-only staff opening SITE',
    currentApp: 'site',
    tokenRoles: [CATS_INTERNAL],
    apps: ['site', 'cats'],
    sections: SITE_PUBLIC_MENU,
    userRoles: ['public'],
    primaryRole: 'public',
    hasAccess: true,
  },
  {
    name: 'external client in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_CLIENT],
    identityProvider: 'bceid',
    apps: ['site'],
    sections: SITE_CLIENT_MENU,
    userRoles: ['client'],
    primaryRole: 'client',
    hasAccess: true,
  },
  {
    name: 'client role wins over internal (SITE priority)',
    currentApp: 'site',
    tokenRoles: [SITE_INTERNAL, SITE_CLIENT],
    apps: ['site'],
    sections: SITE_CLIENT_MENU,
    userRoles: ['client', 'internal'],
    primaryRole: 'client',
    hasAccess: true,
  },
  {
    name: 'public (no roles) in SITE',
    currentApp: 'site',
    tokenRoles: undefined,
    apps: ['site'],
    sections: SITE_PUBLIC_MENU,
    userRoles: ['public'],
    primaryRole: 'public',
    hasAccess: true,
  },
];

describe('resolvePlatformNav', () => {
  it.each(cases)('$name', (c) => {
    const result = resolvePlatformNav({
      currentApp: c.currentApp,
      tokenRoles: c.tokenRoles,
      identityProvider: c.identityProvider,
      urls,
      roleConfig,
    });
    expect(result.apps.map((a) => a.id)).toEqual(c.apps);
    expect(labels(result.sections)).toEqual(c.sections);
    expect(result.userRoles).toEqual(c.userRoles);
    expect(result.primaryRole).toBe(c.primaryRole);
    expect(result.hasAccess).toBe(c.hasAccess);
  });

  it('takes app URLs from the input', () => {
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL, SITE_INTERNAL],
      urls,
    });
    expect(result.apps).toEqual([
      { id: 'site', label: 'SITE', href: urls.site },
      { id: 'cats', label: 'CATS', href: urls.cats },
    ]);
  });

  it('gives nobody the manager role when the manager role name is not configured', () => {
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL, 'cats-cssa-manager'],
      urls,
    });
    expect(result.userRoles).toEqual(['internal']);
    expect(labels(result.sections)).toEqual(CATS_STAFF);
  });

  it('uses role names from the app config', () => {
    const result = resolvePlatformNav({
      currentApp: 'site',
      tokenRoles: ['custom-registrar'],
      urls,
      roleConfig: { siteSr: 'custom-registrar' },
    });
    expect(result.primaryRole).toBe('sr');
  });

  it('accepts a single role string from the token', () => {
    const result = resolvePlatformNav({ currentApp: 'cats', tokenRoles: CATS_INTERNAL, urls });
    expect(result.hasAccess).toBe(true);
  });

  it('does not let callers mutate the shared config', () => {
    const first = resolvePlatformNav({ currentApp: 'site', tokenRoles: [SITE_SR], urls });
    first.sections.pop();
    const second = resolvePlatformNav({ currentApp: 'site', tokenRoles: [SITE_SR], urls });
    expect(labels(second.sections)).toEqual(SITE_SR_MENU);
  });
});

describe('mergeRoleConfig', () => {
  it('ignores blank values from unset env vars', () => {
    expect(mergeRoleConfig({ catsInternal: '', siteSr: '  ' })).toMatchObject({
      catsInternal: 'cats-internal-user',
      siteSr: 'site-site-registrar',
    });
  });

  it('trims configured values', () => {
    expect(mergeRoleConfig({ catsManager: ' mgr ' }).catsManager).toBe('mgr');
  });
});

describe('normalizeTokenRoles', () => {
  it.each([
    [undefined, []],
    [null, []],
    ['', []],
    ['a', ['a']],
    [
      ['a', 1, 'b'],
      ['a', 'b'],
    ],
  ])('%j → %j', (input, expected) => {
    expect(normalizeTokenRoles(input)).toEqual(expected);
  });
});
