/**
 * @bcgov/srs-ui (proof of concept, ADR 0006).
 *
 * Importing the package registers the custom elements (`<srs-tabs>`). The styles are a separate
 * import: `@bcgov/srs-ui/css`.
 */
import { defineSrsTabs } from './js/tabs';

export { SrsTabs, defineSrsTabs } from './js/tabs';
export type { SrsTabChangeDetail } from './js/tabs';

/** Registers every custom element in the package. Called on import; safe to call again. */
export function defineSrsUi() {
  defineSrsTabs();
}

defineSrsUi();
