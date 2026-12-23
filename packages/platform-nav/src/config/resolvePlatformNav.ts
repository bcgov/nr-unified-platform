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
  /** Other SRS apps for the subheader (for example Billing, My Work), shown after SITE and CATS. */
  additionalApps?: AppLink[];
  /** Override the subheader labels (defaults: SITE "Site Registry", CATS "Applications"). */
  appLabels?: Partial<Record<PlatformAppId, string>>;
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
  /** The current app's links for the second header row, already filtered by `userRoles`. */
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
}

/** Subheader labels from the platform design. */
/** Splits `"a, b"` or `['a', 'b']` into trimmed, non-empty ids. */
function parseIdList(value: readonly string[] | string | undefined): string[] {
  const parts = typeof value === 'string' ? value.split(',') : (value ?? []);
  return parts.map((part) => part.trim()).filter(Boolean);
}

const APP_LABELS: Record<PlatformAppId, string> = { site: 'Site Registry', cats: 'Applications' };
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
  const apps: AppLink[] = [
    ...APP_ORDER.filter((id) => access[id] || id === input.currentApp).map((id) => ({
      id,
      label: labels[id],
      href: input.urls[id],
    })),
    ...(input.additionalApps ?? []),
  ].filter((app) => app.id === input.currentApp || !hidden.has(app.id));
  const shown = (items: readonly NavItem[]) => items.filter((item) => !hidden.has(item.id));

  if (input.currentApp === 'cats') {
    const primaryRole = access.cats ? CatsRole.INTERNAL : CatsRole.NOT_LOGGED_IN;
    const sections = access.cats ? filterByRoles(shown(CATS_SECTIONS), catsRoles) : [];
    return {
      currentApp: 'cats',
      apps,
      sections,
      userRoles: catsRoles,
      primaryRole,
      hasAccess: access.cats,
      showPlatformNav: access.cats,
      access,
    };
  }

  const userRoles = siteRoles.length > 0 ? siteRoles : [SiteRole.PUBLIC];
  // SITE shows its client UI when the client role is present (client > sr > internal).
  const siteStaffNav = access.site && sitePrimary !== SiteRole.CLIENT;
  return {
    currentApp: 'site',
    apps,
    // Proof of concept: platform navigation for SITE staff only; clients and the public keep
    // today's SITE header (ADR 0004).
    sections: siteStaffNav ? filterByRoles(shown(SITE_SECTIONS), userRoles) : [],
    userRoles,
    primaryRole: sitePrimary,
    // SITE also serves external clients and the public, so everyone may use it.
    hasAccess: true,
    showPlatformNav: siteStaffNav,
    access,
  };
}
