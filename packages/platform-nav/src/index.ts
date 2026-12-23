import './PlatformHeader/PlatformHeader.css';

export { PlatformHeader } from './PlatformHeader/PlatformHeader';
export type { PlatformHeaderProps } from './PlatformHeader/PlatformHeader';
export { filterByRoles, findActive } from './PlatformHeader/navUtils';
export type { AppId, AppLink, LinkRenderProps, NavItem, RenderLink } from './types';

export { resolvePlatformNav } from './config/resolvePlatformNav';
export type {
  PlatformAppId,
  ResolvePlatformNavInput,
  ResolvedPlatformNav,
} from './config/resolvePlatformNav';
export { CATS_SECTIONS } from './config/catsNav';
export { SITE_SECTIONS } from './config/siteNav';
export {
  CatsRole,
  DEFAULT_ROLE_CONFIG,
  SiteRole,
  mergeRoleConfig,
  normalizeTokenRoles,
} from './config/roles';
export type { PlatformRoleConfig } from './config/roles';
