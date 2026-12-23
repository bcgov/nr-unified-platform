import type { AppId, AppLink, NavItem } from '../types';

/**
 * Drops apps marked `hidden`, and those marked `notImplemented` when `showNotImplemented` is
 * off. The current app is always shown.
 */
export function visibleApps(
  apps: AppLink[],
  currentApp: AppId,
  showNotImplemented = true,
): AppLink[] {
  return apps.filter(
    (app) => app.id === currentApp || (!app.hidden && (showNotImplemented || !app.notImplemented)),
  );
}

/** Whether a link belongs to the current app (no `app`, or the current one). */
export function isOwnLink(item: NavItem, currentApp: AppId): boolean {
  return item.app === undefined || item.app === currentApp;
}

/**
 * Keeps the links to show: the current app's filtered by `userRoles` (see `filterByRoles`), and
 * other apps' links as given (already filtered by their own app's roles), minus `hidden` ones.
 * The order is kept.
 */
export function visibleSections(
  items: NavItem[],
  currentApp: AppId,
  userRoles: readonly string[],
): NavItem[] {
  return items.flatMap((item) => {
    if (item.hidden) return [];
    return isOwnLink(item, currentApp) ? filterByRoles([item], userRoles) : [item];
  });
}

/**
 * Drops items marked `notImplemented` (and their children) when `showNotImplemented` is off.
 */
export function withoutNotImplemented(items: NavItem[], showNotImplemented = true): NavItem[] {
  if (showNotImplemented) return items;
  return items
    .filter((item) => !item.notImplemented)
    .map((item) =>
      item.children ? { ...item, children: withoutNotImplemented(item.children) } : item,
    );
}

/**
 * Keeps the items the user may see: not `hidden`, and allowed for the user's roles. A parent
 * whose children are all hidden is hidden too.
 */
export function filterByRoles(items: NavItem[], userRoles: readonly string[]): NavItem[] {
  const roles = new Set(userRoles);
  const result: NavItem[] = [];
  for (const item of items) {
    if (item.hidden) continue;
    if (item.requiredRoles && item.requiredRoles.length > 0) {
      if (!item.requiredRoles.some((role) => roles.has(role))) continue;
    }
    if (item.children && item.children.length > 0) {
      const children = filterByRoles(item.children, userRoles);
      if (children.length === 0) continue;
      result.push({ ...item, children });
    } else {
      result.push(item);
    }
  }
  return result;
}

function stripTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

/** Length of the longest prefix of `path` that `prefix` matches on a segment boundary, or -1. */
function prefixMatchLength(path: string, prefix: string): number {
  const p = stripTrailingSlash(path);
  const pre = stripTrailingSlash(prefix);
  if (pre === '/') return p === '/' ? 1 : -1;
  if (p === pre || p.startsWith(pre + '/')) return pre.length;
  return -1;
}

function itemMatchLength(item: NavItem, path: string): number {
  const own = [item.href, ...(item.activeFor ?? [])].map((prefix) =>
    prefixMatchLength(path, prefix),
  );
  const fromChildren = (item.children ?? []).map((child) => itemMatchLength(child, path));
  return Math.max(-1, ...own, ...fromChildren);
}

/** Returns the item that best matches `path` (longest prefix, its own or a child's), if any. */
export function findActive(items: NavItem[], path: string | undefined): NavItem | undefined {
  if (!path) return undefined;
  const pathname = path.split(/[?#]/)[0];
  let best: NavItem | undefined;
  let bestLength = -1;
  for (const item of items) {
    const length = itemMatchLength(item, pathname);
    if (length > bestLength) {
      best = item;
      bestLength = length;
    }
  }
  return best;
}
