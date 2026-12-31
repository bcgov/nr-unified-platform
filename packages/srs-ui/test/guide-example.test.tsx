// Keeps docs/WRITING_REACT_COMPONENTS.md honest: the Disclosure example is copied here verbatim
// (only the import path differs) and must compile, behave and pass axe.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axeViolations } from '../src/test-utils/axe';
import {
  createContext,
  forwardRef,
  useContext,
  useId,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
} from 'react';
import { Slot, composeEventHandlers, useControllableState } from '../src/react';

interface DisclosureContextValue {
  contentId: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}
const DisclosureContext = createContext<DisclosureContextValue | null>(null);
const useDisclosure = (part: string) => {
  const context = useContext(DisclosureContext);
  if (!context) throw new Error(`<Disclosure.${part}> must be used inside <Disclosure.Root>.`);
  return context;
};

export interface DisclosureRootProps extends HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const Root = forwardRef<HTMLDivElement, DisclosureRootProps>(function DisclosureRoot(
  { open: openProp, defaultOpen = false, onOpenChange, ...props },
  ref,
) {
  const [open, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = `srs-disclosure${useId().replace(/:/g, '')}`;
  return (
    <DisclosureContext.Provider value={{ contentId, open, setOpen }}>
      <div ref={ref} data-state={open ? 'open' : 'closed'} {...props} />
    </DisclosureContext.Provider>
  );
});

const Trigger = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }
>(function DisclosureTrigger({ asChild = false, onClick, ...props }, ref) {
  const { contentId, open, setOpen } = useDisclosure('Trigger');
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : 'button'}
      data-variant="tertiary"
      aria-expanded={open}
      aria-controls={contentId}
      data-state={open ? 'open' : 'closed'}
      onClick={composeEventHandlers(onClick, () => setOpen(!open))}
      {...props}
    />
  );
});

const Content = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function DisclosureContent(props, ref) {
    const { contentId, open } = useDisclosure('Content');
    return (
      <div
        ref={ref}
        id={contentId}
        hidden={!open}
        data-state={open ? 'open' : 'closed'}
        {...props}
      />
    );
  },
);

export const Disclosure = { Root, Trigger, Content };

describe('guide example: Disclosure', () => {
  it('toggles, wires aria-expanded/aria-controls, and passes axe', async () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <div className="srs-ui">
        <Disclosure.Root onOpenChange={onOpenChange}>
          <Disclosure.Trigger>Show site history</Disclosure.Trigger>
          <Disclosure.Content>History</Disclosure.Content>
        </Disclosure.Root>
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'Show site history' });
    const content = screen.getByText('History');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-controls', content.id);
    expect(content).not.toBeVisible();
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(content).toBeVisible();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(await axeViolations(container)).toEqual([]);
  });
});
