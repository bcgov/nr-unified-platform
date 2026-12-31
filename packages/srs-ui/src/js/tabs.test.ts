import userEvent from '@testing-library/user-event';
import { axeViolations } from '../test-utils/axe';
import { SrsTabs, defineSrsTabs } from './tabs';

defineSrsTabs();

function mount(html: string) {
  const root = document.createElement('div');
  root.className = 'srs-ui';
  root.innerHTML = html;
  document.body.append(root);
  const el = root.querySelector('srs-tabs') as SrsTabs;
  const tabs = () => el.tabs;
  const panels = () => el.panels;
  return { root, el, tabs, panels };
}

const markup = (attrs = '') => `
  <srs-tabs ${attrs}>
    <div role="tablist" aria-label="Site details">
      <button role="tab">Summary</button>
      <button role="tab">Participants</button>
      <button role="tab">Documents</button>
    </div>
    <div role="tabpanel">Summary panel</div>
    <div role="tabpanel">Participants panel</div>
    <div role="tabpanel">Documents panel</div>
  </srs-tabs>`;

// MutationObserver callbacks run as microtasks.
const flush = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<srs-tabs>', () => {
  it('registers once, even when defined again', () => {
    expect(customElements.get('srs-tabs')).toBe(SrsTabs);
    expect(() => defineSrsTabs()).not.toThrow();
  });

  it('wires tabs to panels and selects the first tab', () => {
    const { tabs, panels } = mount(markup());
    tabs().forEach((tab, i) => {
      expect(tab.getAttribute('aria-controls')).toBe(panels()[i].id);
      expect(panels()[i].getAttribute('aria-labelledby')).toBe(tab.id);
    });
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs().map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(panels().map((p) => p.hidden)).toEqual([false, true, true]);
  });

  it('starts from the selected-index attribute', () => {
    const { el, panels } = mount(markup('selected-index="2"'));
    expect(el.selectedIndex).toBe(2);
    expect(panels()[2].hidden).toBe(false);
  });

  it('selects on click and fires srs-tab-change once', async () => {
    const { el, tabs, panels } = mount(markup());
    const onChange = vi.fn();
    el.addEventListener('srs-tab-change', (e) => onChange((e as CustomEvent).detail));
    await userEvent.click(tabs()[1]);
    await userEvent.click(tabs()[1]);
    expect(onChange.mock.calls).toEqual([[{ index: 1 }]]);
    expect(panels().map((p) => p.hidden)).toEqual([true, false, true]);
    expect(el.getAttribute('selected-index')).toBe('1');
  });

  it('moves with the arrow keys (wrapping), Home and End, and follows focus', async () => {
    const user = userEvent.setup();
    const { tabs } = mount(markup());
    tabs()[0].focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(tabs()[2]);
    expect(tabs()[2]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(tabs()[0]);
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(tabs()[2]);
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(tabs()[0]);
  });

  it('Tab moves from the selected tab into its panel', async () => {
    const user = userEvent.setup();
    const { tabs, panels } = mount(markup());
    tabs()[0].focus();
    await user.tab();
    expect(document.activeElement).toBe(panels()[0]);
  });

  it('can be driven from the property and the attribute without firing the event', () => {
    const { el, panels } = mount(markup());
    const onChange = vi.fn();
    el.addEventListener('srs-tab-change', onChange);
    el.selectedIndex = 2;
    expect(panels()[2].hidden).toBe(false);
    el.setAttribute('selected-index', '1');
    expect(panels()[1].hidden).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('re-pairs when a tab and a panel are added later', async () => {
    const { el, tabs, panels } = mount(markup());
    el.querySelector('[role="tablist"]')!.insertAdjacentHTML(
      'beforeend',
      '<button role="tab">Notations</button>',
    );
    el.insertAdjacentHTML('beforeend', '<div role="tabpanel">Notations panel</div>');
    await flush();
    expect(tabs()[3].getAttribute('aria-controls')).toBe(panels()[3].id);
    expect(panels()[3].hidden).toBe(true);
  });

  it('leaves a nested tab set alone', () => {
    const { el } = mount(`
      <srs-tabs>
        <div role="tablist" aria-label="Outer"><button role="tab">A</button><button role="tab">B</button></div>
        <div role="tabpanel">
          <srs-tabs>
            <div role="tablist" aria-label="Inner"><button role="tab">A1</button></div>
            <div role="tabpanel">A1 panel</div>
          </srs-tabs>
        </div>
        <div role="tabpanel">B panel</div>
      </srs-tabs>`);
    expect(el.tabs.map((t) => t.textContent)).toEqual(['A', 'B']);
    expect(el.panels).toHaveLength(2);
  });

  it('has no axe violations', async () => {
    const { root } = mount(markup());
    expect(await axeViolations(root)).toEqual([]);
  });
});
