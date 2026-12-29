import './PlatformHeader/PlatformHeader.css';

export { PlatformHeader } from './PlatformHeader/PlatformHeader';
export type { PlatformHeaderProps } from './PlatformHeader/PlatformHeader';
export { PlatformLayout } from './PlatformHeader/PlatformLayout';
export type { PlatformLayoutProps } from './PlatformHeader/PlatformLayout';
export { ProgramRail } from './PlatformHeader/ProgramRail';
export { UserMenu, userInitials } from './PlatformHeader/UserMenu';
export type { PlatformUser, UserMenuProps } from './PlatformHeader/UserMenu';
export type { ProgramRailProps } from './PlatformHeader/ProgramRail';
export {
  filterByRoles,
  findActive,
  isOwnLink,
  visibleApps,
  visibleSections,
  withoutNotImplemented,
} from './PlatformHeader/navUtils';
export { PlatformIcon } from './icons';
export type { PlatformIconName } from './icons';
export type { AppId, AppLink, LinkRenderProps, NavItem, ProgramLink, RenderLink } from './types';

export { resolvePlatformNav } from './config/resolvePlatformNav';
export type {
  PlaceholderAppId,
  PlatformAppId,
  ResolvePlatformNavInput,
  ResolvedPlatformNav,
} from './config/resolvePlatformNav';
export { platformPrograms, SRS_PROGRAM_ID } from './config/programs';
export type { PlatformProgramId } from './config/programs';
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
