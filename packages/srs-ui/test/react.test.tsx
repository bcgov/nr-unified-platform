import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useRef, useState } from 'react';
import '../src/index';

// React 18 renders <srs-tabs> as a plain element: the custom element owns the ARIA attributes,
// React owns the children. Re-renders must not break the wiring.
function SiteTabs({ onChange }: { onChange: (index: number) => void }) {
  const [showNotations, setShowNotations] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const handler = (e: Event) => onChange((e as CustomEvent<{ index: number }>).detail.index);
    el?.addEventListener('srs-tab-change', handler);
    return () => el?.removeEventListener('srs-tab-change', handler);
  }, [onChange]);
  return (
    <div className="srs-ui">
      <button type="button" onClick={() => setShowNotations(true)}>
        Add tab
      </button>
      <srs-tabs ref={ref}>
        <div role="tablist" aria-label="Site details">
          <button role="tab">Summary</button>
          <button role="tab">Participants</button>
          {showNotations && <button role="tab">Notations</button>}
        </div>
        <div role="tabpanel">Summary panel</div>
        <div role="tabpanel">Participants panel</div>
        {showNotations && <div role="tabpanel">Notations panel</div>}
      </srs-tabs>
    </div>
  );
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('<srs-tabs> in React 18', () => {
  it('selects tabs, reports changes, and survives a re-render that adds a tab', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<SiteTabs onChange={onChange} />);

    await user.click(screen.getByRole('tab', { name: 'Participants' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole('tabpanel', { name: 'Participants' })).toHaveTextContent(
      'Participants panel',
    );

    await user.click(screen.getByRole('button', { name: 'Add tab' }));
    await flush();
    // The selection is kept, and the new tab is wired.
    expect(screen.getByRole('tab', { name: 'Participants' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.click(screen.getByRole('tab', { name: 'Notations' }));
    expect(screen.getByRole('tabpanel', { name: 'Notations' })).toHaveTextContent(
      'Notations panel',
    );
    expect(onChange).toHaveBeenLastCalledWith(2);
  });
});
