/**
 * Token role names (Keycloak client roles in `profile.role`) that grant each app role.
 * Each app passes its own env values in; the defaults match the apps' current defaults.
 * See docs/adr/0003-keycloak-and-app-access.md.
 */
export interface PlatformRoleConfig {
  /** CATS `VITE_INTERNAL_USER_ROLE`. */
  catsInternal: string;
  /** CATS `VITE_CATS_CSSA_MANAGER_ROLE`. No default: with none set, nobody is a CATS manager. */
  catsManager?: string;
  /** SITE `REACT_APP_SITE_INTERNAL_USER_ROLE`. */
  siteInternal: string;
  /** SITE `REACT_APP_SITE_REGISTRAR_USER_ROLE`. */
  siteSr: string;
  /** SITE `REACT_APP_SITE_EXTERNAL_USER_ROLE`. */
  siteClient: string;
}

export const DEFAULT_ROLE_CONFIG: Readonly<PlatformRoleConfig> = Object.freeze({
  catsInternal: 'cats-internal-user',
  catsManager: undefined,
  siteInternal: 'site-internal-user',
  siteSr: 'site-site-registrar',
  siteClient: 'site-external-user',
});

/** App-local role names, as used in `NavItem.requiredRoles` and returned in `userRoles`. */
export const CatsRole = {
  INTERNAL: 'internal',
  MANAGER: 'manager',
  EXTERNAL: 'external',
  NOT_LOGGED_IN: 'not-logged-in',
} as const;
export type CatsRole = (typeof CatsRole)[keyof typeof CatsRole];

export const SiteRole = {
  CLIENT: 'client',
  INTERNAL: 'internal',
  SR: 'sr',
  PUBLIC: 'public',
} as const;
export type SiteRole = (typeof SiteRole)[keyof typeof SiteRole];

/** Merges app-supplied role names over the defaults. Blank values (unset env vars) are ignored. */
export function mergeRoleConfig(overrides?: Partial<PlatformRoleConfig>): PlatformRoleConfig {
  const merged: PlatformRoleConfig = { ...DEFAULT_ROLE_CONFIG };
  if (!overrides) return merged;
  (Object.keys(overrides) as (keyof PlatformRoleConfig)[]).forEach((key) => {
    const value = overrides[key];
    if (typeof value === 'string' && value.trim() !== '') merged[key] = value.trim();
  });
  return merged;
}

/** Normalises the token's `role` claim, which may be missing, a string or an array. */
export function normalizeTokenRoles(role: unknown): string[] {
  if (Array.isArray(role)) return role.filter((r): r is string => typeof r === 'string');
  if (typeof role === 'string' && role !== '') return [role];
  return [];
}
