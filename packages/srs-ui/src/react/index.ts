/**
 * @bcgov/srs-ui/react: React components in the style of Radix UI (compound parts, asChild,
 * controlled or uncontrolled state, data-state attributes), styled only by `@bcgov/srs-ui/css`.
 *
 * Importing this entry does not register the custom elements; import `@bcgov/srs-ui` for those.
 */
export { Alert } from './Alert';
export type { AlertProps } from './Alert';
export { Button } from './Button';
export type { ButtonProps } from './Button';
export { Tabs, TabsContent, TabsList, TabsRoot, TabsTrigger } from './Tabs';
export type { TabsContentProps, TabsListProps, TabsRootProps, TabsTriggerProps } from './Tabs';
export {
  Slot,
  composeEventHandlers,
  composeRefs,
  toIdPart,
  useControllableState,
} from './primitives';
