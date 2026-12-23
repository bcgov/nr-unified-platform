import { filterByRoles } from '../PlatformHeader/navUtils';
import type { AppLink, NavItem } from '../types';
import { CATS_SECTIONS } from './catsNav';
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
  /** Entry URLs of both apps, from each app's runtime config. Never hard-coded. */
  urls: { cats: string; site: string };
  /** The app's role-name env values. Blank values fall back to the defaults. */
  roleConfig?: Partial<PlatformRoleConfig>;
}

export interface ResolvedPlatformNav {
  currentApp: PlatformAppId;
  /** Apps for the switcher: the staff apps the user can use, always including the current one. */
  apps: AppLink[];
  /** The current app's sections, already filtered by `userRoles`. */
  sections: NavItem[];
  /** App-local roles for the current app, for `PlatformHeader.userRoles`. */
  userRoles: string[];
  /** The role that picks the menu: CATS `internal` or `not-logged-in`; SITE `client`, `sr`, `internal` or `public`. */
  primaryRole: string;
  /** Whether the user is allowed to use the current app (ADR 0003). */
  hasAccess: boolean;
  /** Staff app access, independent of the current app. */
  access: { cats: boolean; site: boolean };
}

const APP_LABELS: Record<PlatformAppId, string> = { site: 'SITE', cats: 'CATS' };
/** Display order in the switcher, as in the design: SITE | CATS. */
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

  const apps: AppLink[] = APP_ORDER.filter((id) => access[id] || id === input.currentApp).map(
    (id) => ({ id, label: APP_LABELS[id], href: input.urls[id] }),
  );

  if (input.currentApp === 'cats') {
    const primaryRole = access.cats ? CatsRole.INTERNAL : CatsRole.NOT_LOGGED_IN;
    const sections = access.cats ? filterByRoles([...CATS_SECTIONS], catsRoles) : [];
    return {
      currentApp: 'cats',
      apps,
      sections,
      userRoles: catsRoles,
      primaryRole,
      hasAccess: access.cats,
      access,
    };
  }

  const userRoles = siteRoles.length > 0 ? siteRoles : [SiteRole.PUBLIC];
  return {
    currentApp: 'site',
    apps,
    sections: filterByRoles([...SITE_SECTIONS[sitePrimary]], userRoles),
    userRoles,
    primaryRole: sitePrimary,
    // SITE also serves external clients and the public, so everyone may use it.
    hasAccess: true,
    access,
  };
}
