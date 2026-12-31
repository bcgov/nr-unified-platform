/**
 * `<srs-tabs>`: adds tab behaviour to plain markup, following the WAI-ARIA Authoring Practices
 * "Tabs with automatic activation" pattern.
 *
 * ```html
 * <srs-tabs>
 *   <div role="tablist" aria-label="Site details">
 *     <button role="tab">Summary</button>
 *     <button role="tab">Participants</button>
 *   </div>
 *   <div role="tabpanel">...</div>
 *   <div role="tabpanel">...</div>
 * </srs-tabs>
 * ```
 *
 * Tabs and panels are paired by order. The element owns `aria-selected`, `aria-controls`,
 * `aria-labelledby`, `tabindex`, `hidden` and missing `id`s: don't set them in the markup (or
 * from React). It re-pairs when tabs or panels are added or removed, so a framework can
 * re-render the children freely.
 *
 * - `selected-index` attribute / `selectedIndex` property: the selected tab (default 0, or the
 *   tab rendered with `aria-selected="true"`).
 * - `srs-tab-change` event (bubbles) with `detail: { index }` when the user selects a tab.
 * - Keyboard: Left/Right (wrapping), Home, End. Tab moves into the panel.
 */

export interface SrsTabChangeDetail {
  index: number;
}

let nextId = 0;
const uid = (prefix: string) => `srs-${prefix}-${++nextId}`;

// SSR and old test environments have no HTMLElement; the class is then never defined.
const Base = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;

export class SrsTabs extends Base {
  static get observedAttributes() {
    return ['selected-index'];
  }

  private observer: MutationObserver | null = null;
  private current = -1;

  connectedCallback() {
    this.addEventListener('click', this.onClick);
    this.addEventListener('keydown', this.onKeyDown);
    this.observer = new MutationObserver(() => this.sync());
    this.observer.observe(this, { childList: true, subtree: true });
    this.sync();
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('keydown', this.onKeyDown);
    this.observer?.disconnect();
    this.observer = null;
  }

  attributeChangedCallback(_name: string, _old: string | null, value: string | null) {
    const index = Number(value);
    if (Number.isInteger(index) && index !== this.current) this.select(index, false);
  }

  get selectedIndex() {
    return this.current;
  }

  set selectedIndex(index: number) {
    this.select(index, false);
  }

  /** The tabs of this element, not of tab sets nested inside its panels. */
  get tabs(): HTMLElement[] {
    const list = this.querySelector(':scope > [role="tablist"]');
    return list ? Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')) : [];
  }

  get panels(): HTMLElement[] {
    return Array.from(this.querySelectorAll<HTMLElement>(':scope > [role="tabpanel"]'));
  }

  private sync() {
    const { tabs, panels } = this;
    if (tabs.length === 0) return;
    // Our own attribute writes trigger the observer again; pause it while we write.
    this.observer?.disconnect();
    tabs.forEach((tab, i) => {
      if (!tab.id) tab.id = uid('tab');
      const panel = panels[i];
      if (panel) {
        if (!panel.id) panel.id = uid('panel');
        tab.setAttribute('aria-controls', panel.id);
        panel.setAttribute('aria-labelledby', tab.id);
        // Panels without focusable content need to be reachable with Tab (APG).
        if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '0');
      }
    });
    let index = this.current;
    if (index < 0) {
      const fromAttr = Number(this.getAttribute('selected-index'));
      const preselected = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      index =
        this.hasAttribute('selected-index') && Number.isInteger(fromAttr) ? fromAttr : preselected;
    }
    this.apply(Math.min(Math.max(index, 0), tabs.length - 1));
    this.observer?.observe(this, { childList: true, subtree: true });
  }

  private select(index: number, fromUser: boolean, focus = false) {
    const { tabs } = this;
    if (tabs.length === 0) {
      this.current = index;
      return;
    }
    const next = Math.min(Math.max(index, 0), tabs.length - 1);
    const changed = next !== this.current;
    this.observer?.disconnect();
    this.apply(next);
    this.observer?.observe(this, { childList: true, subtree: true });
    if (focus) tabs[next].focus();
    if (changed && fromUser) {
      this.dispatchEvent(
        new CustomEvent<SrsTabChangeDetail>('srs-tab-change', {
          bubbles: true,
          detail: { index: next },
        }),
      );
    }
  }

  private apply(index: number) {
    this.current = index;
    const { tabs, panels } = this;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
    });
    if (this.getAttribute('selected-index') !== String(index)) {
      this.setAttribute('selected-index', String(index));
    }
  }

  private onClick = (event: Event) => {
    const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]');
    const index = tab ? this.tabs.indexOf(tab) : -1;
    if (index >= 0) this.select(index, true);
  };

  private onKeyDown = (event: KeyboardEvent) => {
    const { tabs } = this;
    const index = tabs.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    const last = tabs.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : -1;
    if (target < 0) return;
    event.preventDefault();
    this.select(target, true, true);
  };
}

/** Registers `<srs-tabs>` once. Safe to call more than once and on the server. */
export function defineSrsTabs(name = 'srs-tabs') {
  if (typeof customElements === 'undefined' || customElements.get(name)) return;
  customElements.define(name, SrsTabs);
}
