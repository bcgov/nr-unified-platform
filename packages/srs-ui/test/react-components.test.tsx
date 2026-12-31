import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, useState, type AnchorHTMLAttributes } from 'react';
import { axeViolations } from '../src/test-utils/axe';
import { Alert, Button, Tabs, useControllableState } from '../src/react';

function SiteTabs(props: Partial<Parameters<typeof Tabs.Root>[0]> & { forceMount?: boolean }) {
  const { forceMount, ...rootProps } = props;
  return (
    <div className="srs-ui">
      <Tabs.Root defaultValue="summary" {...rootProps}>
        <Tabs.List aria-label="Site details">
          <Tabs.Trigger value="summary">Summary</Tabs.Trigger>
          <Tabs.Trigger value="participants">Participants</Tabs.Trigger>
          <Tabs.Trigger value="documents" disabled>
            Documents
          </Tabs.Trigger>
          <Tabs.Trigger value="notations">Notations</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="summary">Summary panel</Tabs.Content>
        <Tabs.Content value="participants" forceMount={forceMount}>
          Participants panel
        </Tabs.Content>
        <Tabs.Content value="documents">Documents panel</Tabs.Content>
        <Tabs.Content value="notations">Notations panel</Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

const tab = (name: string) => screen.getByRole('tab', { name });

describe('Tabs (React)', () => {
  it('renders the tablist markup the srs-ui CSS styles, with ARIA wiring', () => {
    render(<SiteTabs />);
    const summary = tab('Summary');
    expect(summary).toHaveAttribute('aria-selected', 'true');
    expect(summary).toHaveAttribute('data-state', 'active');
    expect(summary).toHaveAttribute('tabindex', '0');
    expect(tab('Participants')).toHaveAttribute('tabindex', '-1');
    const panel = screen.getByRole('tabpanel', { name: 'Summary' });
    expect(summary).toHaveAttribute('aria-controls', panel.id);
    // Inactive panels are not rendered unless forceMount.
    expect(screen.queryByText('Participants panel')).toBeNull();
  });

  it('is uncontrolled by default and reports changes', async () => {
    const onValueChange = vi.fn();
    render(<SiteTabs onValueChange={onValueChange} />);
    await userEvent.click(tab('Participants'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('participants');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Participants panel');
  });

  it('can be controlled by the parent', async () => {
    function Controlled() {
      const [value, setValue] = useState('notations');
      return (
        <>
          <p>Current: {value}</p>
          <SiteTabs value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue('summary')}>
            Reset
          </button>
        </>
      );
    }
    render(<Controlled />);
    expect(tab('Notations')).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(tab('Participants'));
    expect(screen.getByText('Current: participants')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
  });

  it('a controlled Root ignores clicks if the parent does not update', async () => {
    render(<SiteTabs value="summary" onValueChange={() => undefined} />);
    await userEvent.click(tab('Participants'));
    expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
  });

  it('arrow keys skip disabled tabs, wrap, and select on focus (automatic)', async () => {
    const user = userEvent.setup();
    render(<SiteTabs />);
    tab('Summary').focus();
    await user.keyboard('{ArrowRight}');
    expect(tab('Participants')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(tab('Notations')).toHaveFocus(); // Documents is disabled
    expect(tab('Notations')).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(tab('Summary')).toHaveFocus();
    await user.keyboard('{End}');
    expect(tab('Notations')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(tab('Summary')).toHaveFocus();
  });

  it('manual activation moves focus without selecting until Enter', async () => {
    const user = userEvent.setup();
    render(<SiteTabs activationMode="manual" />);
    tab('Summary').focus();
    await user.keyboard('{ArrowRight}');
    expect(tab('Participants')).toHaveFocus();
    expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Enter}');
    expect(tab('Participants')).toHaveAttribute('aria-selected', 'true');
  });

  it('a disabled tab cannot be selected', async () => {
    render(<SiteTabs />);
    await userEvent.click(tab('Documents'));
    expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
  });

  it("a consumer's preventDefault cancels the built-in behaviour", async () => {
    // Manual mode: in automatic mode the click's focus would already select the tab.
    render(
      <Tabs.Root defaultValue="a" activationMode="manual">
        <Tabs.List aria-label="Test">
          <Tabs.Trigger value="a">A</Tabs.Trigger>
          <Tabs.Trigger value="b" onClick={(e) => e.preventDefault()}>
            B
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="a">A panel</Tabs.Content>
        <Tabs.Content value="b">B panel</Tabs.Content>
      </Tabs.Root>,
    );
    await userEvent.click(tab('B'));
    expect(tab('A')).toHaveAttribute('aria-selected', 'true');
  });

  it('forceMount keeps an inactive panel mounted and hidden', () => {
    render(<SiteTabs forceMount />);
    const panel = screen.getByText('Participants panel');
    expect(panel).toHaveAttribute('hidden');
    expect(panel).toHaveAttribute('data-state', 'inactive');
  });

  it('parts outside a Root throw a clear error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Tabs.Trigger value="x">X</Tabs.Trigger>)).toThrow(
      '<Tabs.Trigger> must be used inside <Tabs.Root>.',
    );
    vi.mocked(console.error).mockRestore();
  });

  it('has no axe violations', async () => {
    const { container } = render(<SiteTabs />);
    expect(await axeViolations(container)).toEqual([]);
  });
});

// Stands in for a router link (react-router's <Link> forwards its ref the same way).
const RouterLink = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }
>(function RouterLink({ to, ...props }, ref) {
  return <a ref={ref} href={to} {...props} />;
});

describe('Button (React)', () => {
  it('renders a native button with data-variant, type="button" by default', () => {
    render(<Button variant="danger">Delete site</Button>);
    const button = screen.getByRole('button', { name: 'Delete site' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-variant', 'danger');
    expect(button).not.toHaveAttribute('data-size');
  });

  it('asChild passes props, data attributes, class, handlers and refs to the child', async () => {
    const ref = createRef<HTMLButtonElement>();
    const fromButton = vi.fn();
    const fromChild = vi.fn();
    render(
      <Button
        asChild
        ref={ref}
        variant="secondary"
        size="small"
        className="from-button"
        onClick={fromButton}
      >
        <RouterLink to="/sites/new" className="from-child" onClick={fromChild}>
          New site
        </RouterLink>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'New site' });
    expect(link).toHaveAttribute('href', '/sites/new');
    expect(link).toHaveAttribute('data-variant', 'secondary');
    expect(link).toHaveAttribute('data-size', 'small');
    expect(link).not.toHaveAttribute('type');
    expect(link).toHaveClass('from-button', 'from-child');
    expect(ref.current).toBe(link);
    await userEvent.click(link);
    expect(fromChild).toHaveBeenCalledTimes(1);
    expect(fromButton).toHaveBeenCalledTimes(1);
    expect(fromChild.mock.invocationCallOrder[0]).toBeLessThan(
      fromButton.mock.invocationCallOrder[0],
    );
  });
});

describe('Alert (React)', () => {
  it('is a status by default and an alert when urgent', () => {
    render(
      <>
        <Alert variant="success">Saved.</Alert>
        <Alert variant="danger" urgent>
          Could not save.
        </Alert>
      </>,
    );
    expect(screen.getByRole('status')).toHaveAttribute('data-variant', 'success');
    expect(screen.getByRole('alert')).toHaveAttribute('data-variant', 'danger');
  });
});

describe('useControllableState', () => {
  function Counter({ value, onChange }: { value?: number; onChange?: (v: number) => void }) {
    const [count, setCount] = useControllableState({ prop: value, defaultProp: 0, onChange });
    return (
      <button type="button" onClick={() => setCount(count + 1)}>
        {count}
      </button>
    );
  }

  it('owns the state when uncontrolled and calls onChange', async () => {
    const onChange = vi.fn();
    render(<Counter onChange={onChange} />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('1');
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('follows the prop when controlled', async () => {
    const onChange = vi.fn();
    render(<Counter value={5} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('5');
    expect(onChange).toHaveBeenCalledWith(6);
  });
});
