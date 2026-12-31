/**
 * JSX types for the custom elements, for React 18 apps. Opt in once, for example in the app's
 * `src/react-app-env.d.ts` or `vite-env.d.ts`:
 *
 *   /// <reference types="@bcgov/srs-ui/jsx" />
 *
 * React 18 passes attributes, not properties, to custom elements and doesn't map `onXxx`
 * props to custom events: use `selected-index` and listen for `srs-tab-change` with a ref.
 */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type SrsTabsAttributes = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  'selected-index'?: number | string;
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'srs-tabs': SrsTabsAttributes;
    }
  }
}
