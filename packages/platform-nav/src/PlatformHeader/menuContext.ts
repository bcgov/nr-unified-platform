import { createContext } from 'react';

/**
 * Tells slot content (such as `UserMenu`) that it is rendered inside the small-screen menu,
 * and how to close that menu after an action.
 */
export interface MenuPlacement {
  inMenu: boolean;
  closeMenu?: () => void;
}

export const MenuPlacementContext = createContext<MenuPlacement>({ inMenu: false });
