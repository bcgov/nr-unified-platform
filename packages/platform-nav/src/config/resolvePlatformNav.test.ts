import { resolvePlatformNav, type PlatformAppId } from './resolvePlatformNav';
import { mergeRoleConfig, normalizeTokenRoles } from './roles';

const urls = { cats: 'https://epp.example/cats/', site: 'https://epp.example/site/' };
const roleConfig = { catsManager: 'cats-cssa-manager' };

const CATS_INTERNAL = 'cats-internal-user';
const CATS_MANAGER = 'cats-cssa-manager';
const SITE_INTERNAL = 'site-internal-user';
const SITE_SR = 'site-site-registrar';
const SITE_CLIENT = 'site-external-user';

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
  showPlatformNav: boolean;
}

const cases: Case[] = [
  // CATS
  {
    name: 'CATS-only staff in CATS',
    currentApp: 'cats',
    tokenRoles: [CATS_INTERNAL],
    apps: ['cats'],
    sections: ['Manage'],
    userRoles: ['internal'],
    primaryRole: 'internal',
    hasAccess: true,
    showPlatformNav: true,
  },
  {
    name: 'CATS manager in CATS',
    currentApp: 'cats',
    tokenRoles: [CATS_INTERNAL, CATS_MANAGER],
    apps: ['cats'],
    sections: ['Manage'],
    userRoles: ['internal', 'manager'],
    primaryRole: 'internal',
    hasAccess: true,
    showPlatformNav: true,
  },
  {
    name: 'staff with both apps, in CATS',
    currentApp: 'cats',
    tokenRoles: [CATS_INTERNAL, SITE_INTERNAL],
    apps: ['site', 'cats'],
    sections: ['Manage'],
    userRoles: ['internal'],
    primaryRole: 'internal',
    hasAccess: true,
    showPlatformNav: true,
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
    showPlatformNav: false,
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
    showPlatformNav: false,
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
    showPlatformNav: false,
  },
  // SITE
  {
    name: 'SITE-only staff in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_INTERNAL],
    apps: ['site'],
    sections: [],
    userRoles: ['internal'],
    primaryRole: 'internal',
    hasAccess: true,
    showPlatformNav: true,
  },
  {
    name: 'site registrar in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_SR],
    apps: ['site'],
    sections: ['SR Approvals'],
    userRoles: ['sr'],
    primaryRole: 'sr',
    hasAccess: true,
    showPlatformNav: true,
  },
  {
    name: 'site registrar who is also internal',
    currentApp: 'site',
    tokenRoles: [SITE_INTERNAL, SITE_SR],
    apps: ['site'],
    sections: ['SR Approvals'],
    userRoles: ['sr', 'internal'],
    primaryRole: 'sr',
    hasAccess: true,
    showPlatformNav: true,
  },
  {
    name: 'staff with both apps, in SITE',
    currentApp: 'site',
    tokenRoles: [SITE_SR, CATS_INTERNAL, CATS_MANAGER],
    apps: ['site', 'cats'],
    sections: ['SR Approvals', 'Manage'],
    userRoles: ['sr'],
    primaryRole: 'sr',
    hasAccess: true,
    showPlatformNav: true,
  },
  {
    name: 'CATS-only staff opening SITE',
    currentApp: 'site',
    tokenRoles: [CATS_INTERNAL],
    apps: ['site', 'cats'],
    sections: ['Manage'],
    userRoles: ['public'],
    primaryRole: 'public',
    hasAccess: true,
    showPlatformNav: false,
  },
  {
    name: 'external client in SITE (keeps the SITE header)',
    currentApp: 'site',
    tokenRoles: [SITE_CLIENT],
    identityProvider: 'bceid',
    apps: ['site'],
    sections: [],
    userRoles: ['client'],
    primaryRole: 'client',
    hasAccess: true,
    showPlatformNav: false,
  },
  {
    name: 'client role wins over internal (SITE priority)',
    currentApp: 'site',
    tokenRoles: [SITE_INTERNAL, SITE_CLIENT],
    apps: ['site'],
    sections: [],
    userRoles: ['client', 'internal'],
    primaryRole: 'client',
    hasAccess: true,
    showPlatformNav: false,
  },
  {
    name: 'public (no roles) in SITE',
    currentApp: 'site',
    tokenRoles: undefined,
    apps: ['site'],
    sections: [],
    userRoles: ['public'],
    primaryRole: 'public',
    hasAccess: true,
    showPlatformNav: false,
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
    // Real apps only; the Billing and My Work placeholders are covered below.
    expect(result.apps.filter((a) => !a.notImplemented).map((a) => a.id)).toEqual(c.apps);
    expect(result.sections.map((s) => s.label)).toEqual(c.sections);
    expect(result.userRoles).toEqual(c.userRoles);
    expect(result.primaryRole).toBe(c.primaryRole);
    expect(result.hasAccess).toBe(c.hasAccess);
    expect(result.showPlatformNav).toBe(c.showPlatformNav);
  });

  it('takes app URLs from the input and uses the design labels', () => {
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL, SITE_INTERNAL],
      urls,
    });
    expect(result.apps).toEqual([
      { id: 'site', label: 'Site Registry', href: urls.site },
      { id: 'cats', label: 'Applications', href: urls.cats },
      { id: 'billing', label: 'Billing', href: '#', notImplemented: true },
      { id: 'my-work', label: 'My Work', href: '#', notImplemented: true },
    ]);
  });

  it('enables a placeholder app once its URL is configured', () => {
    const result = resolvePlatformNav({
      currentApp: 'site',
      tokenRoles: [SITE_INTERNAL],
      urls: { ...urls, myWork: ' https://epp.example/my-work/ ', billing: '' },
    });
    expect(result.apps.slice(1)).toEqual([
      { id: 'billing', label: 'Billing', href: '#', notImplemented: true },
      { id: 'my-work', label: 'My Work', href: 'https://epp.example/my-work/' },
    ]);
  });

  it('appends additional apps and accepts label overrides', () => {
    const result = resolvePlatformNav({
      currentApp: 'site',
      tokenRoles: [SITE_INTERNAL],
      urls,
      appLabels: { site: 'SITE' },
      additionalApps: [
        { id: 'billing', label: 'Invoices', href: '/billing/' },
        { id: 'reports', label: 'Reports', href: '/reports/' },
      ],
    });
    // An additional app with a placeholder id replaces the placeholder in place.
    expect(result.apps).toEqual([
      { id: 'site', label: 'SITE', href: urls.site },
      { id: 'billing', label: 'Invoices', href: '/billing/' },
      { id: 'my-work', label: 'My Work', href: '#', notImplemented: true },
      { id: 'reports', label: 'Reports', href: '/reports/' },
    ]);
  });

  it('leaves out hidden apps and sections, from a list or an env string', () => {
    const additionalApps = [
      { id: 'billing', label: 'Billing', href: '/billing/' },
      { id: 'my-work', label: 'My Work', href: '/my-work/' },
    ];
    const fromList = resolvePlatformNav({
      currentApp: 'site',
      tokenRoles: [SITE_SR, CATS_INTERNAL],
      urls,
      additionalApps,
      hidden: ['my-work', 'sr-approvals'],
    });
    expect(fromList.apps.map((a) => a.id)).toEqual(['site', 'cats', 'billing']);
    expect(fromList.sections.map((s) => s.label)).toEqual(['Manage']);

    const fromEnv = resolvePlatformNav({
      currentApp: 'site',
      tokenRoles: [SITE_SR, CATS_INTERNAL],
      urls,
      additionalApps,
      hidden: ' billing , my-work,,',
    });
    expect(fromEnv.apps.map((a) => a.id)).toEqual(['site', 'cats']);
    expect(fromEnv.sections.map((s) => s.label)).toEqual(['SR Approvals', 'Manage']);
  });

  it("gives every app's links, the other app's with its full URL", () => {
    const tokenRoles = [SITE_SR, CATS_INTERNAL];
    const inCats = resolvePlatformNav({ currentApp: 'cats', tokenRoles, urls });
    expect(inCats.sections).toEqual([
      expect.objectContaining({
        id: 'sr-approvals',
        app: 'site',
        href: 'https://epp.example/site/review',
      }),
      expect.objectContaining({ id: 'manage', app: 'cats', href: '/people' }),
    ]);
    const inSite = resolvePlatformNav({ currentApp: 'site', tokenRoles, urls });
    expect(inSite.sections).toEqual([
      expect.objectContaining({ id: 'sr-approvals', app: 'site', href: '/review' }),
      expect.objectContaining({
        id: 'manage',
        app: 'cats',
        href: 'https://epp.example/cats/people',
      }),
    ]);
  });

  it("filters each app's links by that app's roles", () => {
    // SR Approvals needs the SITE sr role; internal SITE staff don't get it in either app.
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL, SITE_INTERNAL],
      urls,
    });
    expect(result.sections.map((s) => s.id)).toEqual(['manage']);
  });

  it("joins other apps' links to appBaseUrls when given", () => {
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [SITE_SR, CATS_INTERNAL],
      urls: { ...urls, site: 'https://epp.example/site/search' },
      appBaseUrls: { site: 'https://epp.example/site' },
    });
    expect(result.sections[0].href).toBe('https://epp.example/site/review');
  });

  it.each(['site', 'cats'] as const)(
    'puts the rail programs in %s: SRS current and linking to the app, the others disabled',
    (currentApp) => {
      const nav = resolvePlatformNav({ currentApp, tokenRoles: [], urls });
      expect(nav.currentProgram).toBe('srs');
      expect(nav.programs.map((p) => [p.id, p.href, Boolean(p.disabled)])).toEqual([
        ['srs', urls[currentApp], false],
        ['ipm', '#', true],
        ['ori', '#', true],
        ['haz', '#', true],
      ]);
      expect(nav.programs[0].label).toBe('Site Remediation Services');
      nav.programs.forEach((p) => expect(p.iconSrc).toBeTruthy());
    },
  );

  it('never leaves out the current app', () => {
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL, SITE_INTERNAL],
      urls,
      hidden: 'cats,site,billing,my-work',
    });
    expect(result.apps.map((a) => a.id)).toEqual(['cats']);
  });

  it('keeps Manage active on the person and staff pages', () => {
    const [manage] = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL],
      urls,
    }).sections;
    expect(manage).toMatchObject({ href: '/people', activeFor: ['/person', '/staff'] });
  });

  it('gives nobody the manager role when the manager role name is not configured', () => {
    const result = resolvePlatformNav({
      currentApp: 'cats',
      tokenRoles: [CATS_INTERNAL, 'cats-cssa-manager'],
      urls,
    });
    expect(result.userRoles).toEqual(['internal']);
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
    expect(second.sections.map((s) => s.label)).toEqual(['SR Approvals']);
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
