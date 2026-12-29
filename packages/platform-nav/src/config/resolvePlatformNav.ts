import { filterByRoles } from '../PlatformHeader/navUtils';
import type { AppLink, NavItem, ProgramLink } from '../types';
import { CATS_SECTIONS } from './catsNav';
import { platformPrograms, SRS_PROGRAM_ID } from './programs';
import {
  CatsRole,
  mergeRoleConfig,
  normalizeTokenRoles,
  SiteRole,
  type PlatformRoleConfig,
} from './roles';
import { SITE_SECTIONS } from './siteNav';

export type PlatformAppId = 'cats' | 'site';

export interface ResolvePlatformNavInput {
  /** The app the header is rendered in. */
  currentApp: PlatformAppId;
  /** The token's `profile.role` claim (array, string or missing). */
  tokenRoles: unknown;
  /** The token's `profile.identity_provider` (for example `idir`, `bceid`). */
  identityProvider?: string;
  /**
   * Entry URLs from each app's runtime config. Never hard-coded. Billing and My Work are
   * placeholders: without a URL they are marked `notImplemented` (link `#`).
   */
  urls: { cats: string; site: string; billing?: string; myWork?: string };
  /**
   * Where each app's router paths start, used to link to another app's sections (for example
   * `https://epp.gov.bc.ca/site` + `/review`). Defaults to the app's `urls` entry, which is
   * right when the entry URL is the app's root.
   */
  appBaseUrls?: Partial<Record<PlatformAppId, string>>;
  /** The app's role-name env values. Blank values fall back to the defaults. */
  roleConfig?: Partial<PlatformRoleConfig>;
  /**
   * Other SRS apps, shown after the built-in ones. An app with the id of a built-in app
   * (`billing`, `my-work`) replaces it.
   */
  additionalApps?: AppLink[];
  /** Override the app labels (defaults: "Site Registry", "Applications", "Billing", "My Work"). */
  appLabels?: Partial<Record<PlatformAppId | PlaceholderAppId, string>>;
  /**
   * Ids of apps and sections to leave out, for example while they are not built yet:
   * `['billing', 'my-work']`, or the same as a comma-separated string from an env var
   * (`"billing,my-work"`). The current app is never left out.
   */
  hidden?: readonly string[] | string;
}

export interface ResolvedPlatformNav {
  currentApp: PlatformAppId;
  /** Apps for the subheader: the staff apps the user can use (always including the current one), then `additionalApps`. */
  apps: AppLink[];
  /**
   * The links of every app the user can use, in app order (Site Registry, then Applications),
   * already filtered by each app's roles. Each has `app` set; links of another app carry
   * that app's full URL.
   */
  sections: NavItem[];
  /** App-local roles for the current app, for `PlatformHeader.userRoles`. */
  userRoles: string[];
  /** The role that picks the menu: CATS `internal` or `not-logged-in`; SITE `client`, `sr`, `internal` or `public`. */
  primaryRole: string;
  /** Whether the user is allowed to use the current app (ADR 0003). */
  hasAccess: boolean;
  /**
   * Whether the app should render the platform navigation: true for staff of the current app.
   * When false (SITE clients and the public, or staff without access), keep the app's own header.
   */
  showPlatformNav: boolean;
  /** Staff app access, independent of the current app. */
  access: { cats: boolean; site: boolean };
  /**
   * Programs for the left rail: Site Remediation Services (linking to the current app's entry
   * page), then the other program areas, disabled until they exist.
   */
  programs: ProgramLink[];
  /** The current program: always SRS, which SITE and CATS are both part of. */
  currentProgram: string;
}

/** Joins an app's base URL and a router path: `https://x/site/` + `/review` → `https://x/site/review`. */
function joinUrl(base: string, path: string): string {
  return base.replace(/\/+$/, '') + (path.startsWith('/') ? path : `/${path}`);
}

/** Splits `"a, b"` or `['a', 'b']` into trimmed, non-empty ids. */
function parseIdList(value: readonly string[] | string | undefined): string[] {
  const parts = typeof value === 'string' ? value.split(',') : (value ?? []);
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** SRS apps from the design that are not built yet. */
export type PlaceholderAppId = 'billing' | 'my-work';

const APP_LABELS: Record<PlatformAppId | PlaceholderAppId, string> = {
  site: 'Site Registry',
  cats: 'Applications',
  billing: 'Billing',
  'my-work': 'My Work',
};

/** Placeholder apps, after SITE and CATS, with the `urls` key that enables each one. */
const PLACEHOLDER_APPS: { id: PlaceholderAppId; urlKey: 'billing' | 'myWork' }[] = [
  { id: 'billing', urlKey: 'billing' },
  { id: 'my-work', urlKey: 'myWork' },
];
/** Display order in the subheader, as in the design: Site Registry | Applications. */
const APP_ORDER: PlatformAppId[] = ['site', 'cats'];

/**
 * Works out what the platform header shows for a user: which apps they can switch to,
 * which sections of the current app they see, and their app-local roles.
 */
export function resolvePlatformNav(input: ResolvePlatformNavInput): ResolvedPlatformNav {
  const config = mergeRoleConfig(input.roleConfig);
  const token = new Set(normalizeTokenRoles(input.tokenRoles));
  const has = (role: string | undefined) => role !== undefined && token.has(role);

  // CATS roles, as in CATS isUserOfType.
  const catsRoles: string[] = [];
  if (has(config.catsInternal)) catsRoles.push(CatsRole.INTERNAL);
  if (has(config.catsManager)) catsRoles.push(CatsRole.MANAGER);
  if (input.identityProvider === 'bceid') catsRoles.push(CatsRole.EXTERNAL);

  // SITE roles, as in SITE isUserOfType; primary role in SITE's priority order.
  const siteRoles: string[] = [];
  if (has(config.siteClient)) siteRoles.push(SiteRole.CLIENT);
  if (has(config.siteSr)) siteRoles.push(SiteRole.SR);
  if (has(config.siteInternal)) siteRoles.push(SiteRole.INTERNAL);
  const sitePrimary: SiteRole = (siteRoles[0] as SiteRole | undefined) ?? SiteRole.PUBLIC;

  const access = {
    cats: catsRoles.includes(CatsRole.INTERNAL),
    site: siteRoles.includes(SiteRole.INTERNAL) || siteRoles.includes(SiteRole.SR),
  };

  const hidden = new Set(parseIdList(input.hidden));
  const labels = { ...APP_LABELS, ...input.appLabels };
  const additional = input.additionalApps ?? [];
  const placeholders: AppLink[] = PLACEHOLDER_APPS.map(({ id, urlKey }) => {
    const replacement = additional.find((app) => app.id === id);
    if (replacement) return replacement;
    const url = input.urls[urlKey]?.trim();
    // Without a URL the app is not built yet; the header can hide it (showNotImplemented).
    return url
      ? { id, label: labels[id], href: url }
      : { id, label: labels[id], href: '#', notImplemented: true };
  });
  const apps: AppLink[] = [
    ...APP_ORDER.filter((id) => access[id] || id === input.currentApp).map((id) => ({
      id,
      label: labels[id],
      href: input.urls[id],
    })),
    ...placeholders,
    ...additional.filter((app) => !PLACEHOLDER_APPS.some(({ id }) => id === app.id)),
  ].filter((app) => app.id === input.currentApp || !hidden.has(app.id));
  const shown = (items: readonly NavItem[]) => items.filter((item) => !hidden.has(item.id));

  const userRolesFor = {
    cats: catsRoles,
    site: siteRoles.length > 0 ? siteRoles : [SiteRole.PUBLIC],
  };
  // SITE shows its client UI when the client role is present (client > sr > internal).
  const siteStaffNav = access.site && sitePrimary !== SiteRole.CLIENT;
  // Proof of concept: SITE links for SITE staff only; clients and the public keep today's
  // SITE header (ADR 0004).
  const sectionsOf: Record<PlatformAppId, readonly NavItem[]> = {
    cats: access.cats ? CATS_SECTIONS : [],
    site: siteStaffNav ? SITE_SECTIONS : [],
  };
  // Every app's links, shown whichever app is current (ADR 0004).
  const sections: NavItem[] = APP_ORDER.flatMap((id) =>
    filterByRoles(shown(sectionsOf[id]), userRolesFor[id]).map((item) => ({
      ...item,
      app: id,
      href:
        id === input.currentApp
          ? item.href
          : joinUrl(input.appBaseUrls?.[id] ?? input.urls[id], item.href),
    })),
  );

  const programs = platformPrograms(input.urls[input.currentApp]);
  const program = { programs, currentProgram: SRS_PROGRAM_ID };

  if (input.currentApp === 'cats') {
    const primaryRole = access.cats ? CatsRole.INTERNAL : CatsRole.NOT_LOGGED_IN;
    return {
      currentApp: 'cats',
      apps,
      sections,
      userRoles: catsRoles,
      primaryRole,
      hasAccess: access.cats,
      showPlatformNav: access.cats,
      access,
      ...program,
    };
  }

  return {
    currentApp: 'site',
    apps,
    sections,
    userRoles: userRolesFor.site,
    primaryRole: sitePrimary,
    // SITE also serves external clients and the public, so everyone may use it.
    hasAccess: true,
    showPlatformNav: siteStaffNav,
    access,
    ...program,
  };
}
