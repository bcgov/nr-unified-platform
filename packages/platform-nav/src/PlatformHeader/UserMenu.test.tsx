import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { axeViolations } from '../test-utils/axe';
import { PlatformHeader } from './PlatformHeader';
import { UserMenu, userInitials } from './UserMenu';

const user = { name: 'Jane Doe', email: 'jane.doe@example.com' };

describe('userInitials', () => {
  it.each([
    ['Jane Doe', 'JD'],
    ['Jane Mary Doe', 'JD'],
    ['Doe, Jane ENV:EX', 'JD'],
    ['jane', 'J'],
    ['', ''],
  ])('%j → %j', (name, expected) => {
    expect(userInitials(name)).toBe(expected);
  });
});

describe('UserMenu', () => {
  it('shows the logged-in user initials and names the button', () => {
    render(<UserMenu user={user} />);
    const button = screen.getByRole('button', { name: 'Account: Jane Doe' });
    expect(button).toHaveTextContent('JD');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a photo with empty alt when one is given', () => {
    const { container } = render(<UserMenu user={{ ...user, avatarSrc: '/me.png' }} />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('opens with the name, email and Log out, and logs out', async () => {
    const onLogout = vi.fn();
    const u = userEvent.setup();
    render(<UserMenu user={user} onLogout={onLogout} />);
    const button = screen.getByRole('button', { name: 'Account: Jane Doe' });
    await u.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('jane.doe@example.com')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Log out' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
  });

  it('offers Log in when nobody is logged in', async () => {
    const onLogin = vi.fn();
    const u = userEvent.setup();
    render(<UserMenu onLogin={onLogin} />);
    await u.click(screen.getByRole('button', { name: 'Account: not logged in' }));
    await u.click(screen.getByRole('button', { name: 'Log in' }));
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and returns focus to the avatar', async () => {
    const u = userEvent.setup();
    render(<UserMenu user={user} />);
    const button = screen.getByRole('button', { name: 'Account: Jane Doe' });
    await u.click(button);
    await u.tab();
    expect(screen.getByRole('button', { name: 'Log out' })).toHaveFocus();
    await u.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('closes on a click outside', async () => {
    const u = userEvent.setup();
    render(
      <>
        <UserMenu user={user} />
        <p>Elsewhere</p>
      </>,
    );
    await u.click(screen.getByRole('button', { name: 'Account: Jane Doe' }));
    await u.click(screen.getByText('Elsewhere'));
    expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
  });

  it('sits right of the utilities in the header, and has no axe violations', async () => {
    const u = userEvent.setup();
    const { container } = render(
      <PlatformHeader
        currentApp="site"
        apps={[{ id: 'site', label: 'Site Registry', href: '/site/' }]}
        sections={[]}
        userRoles={[]}
        utilities={<button type="button">Help</button>}
        account={<UserMenu user={user} />}
      />,
    );
    await u.tab();
    await u.tab();
    expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole('button', { name: 'Account: Jane Doe' })).toHaveFocus();
    await u.keyboard('{Enter}');
    expect(await axeViolations(container)).toEqual([]);
  });

  describe('in the small-screen menu', () => {
    function renderHeader(account: ReactNode) {
      return render(
        <PlatformHeader
          currentApp="site"
          apps={[{ id: 'site', label: 'Site Registry', href: '/site/' }]}
          sections={[]}
          userRoles={[]}
          account={account}
        />,
      );
    }

    it('shows the avatar, name, email and Log out inline, and closes the menu after logout', async () => {
      const onLogout = vi.fn();
      const u = userEvent.setup();
      const { container } = renderHeader(<UserMenu user={user} onLogout={onLogout} />);
      const menuButton = screen.getByRole('button', { name: 'Menu' });
      await u.click(menuButton);

      const account = screen.getByRole('group', { name: 'Account' });
      expect(container.querySelector('.srs-pnav__mobile-account')).toContainElement(account);
      expect(within(account).getByText('Jane Doe')).toBeInTheDocument();
      expect(within(account).getByText('jane.doe@example.com')).toBeInTheDocument();
      expect(within(account).getByText('JD')).toHaveAttribute('aria-hidden', 'true');
      expect(within(account).queryByRole('button', { name: /Account/ })).toBeNull();
      expect(await axeViolations(container)).toEqual([]);

      await u.click(within(account).getByRole('button', { name: 'Log out' }));
      expect(onLogout).toHaveBeenCalledTimes(1);
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('offers Log in when nobody is logged in', async () => {
      const onLogin = vi.fn();
      const u = userEvent.setup();
      renderHeader(<UserMenu onLogin={onLogin} />);
      await u.click(screen.getByRole('button', { name: 'Menu' }));
      const account = screen.getByRole('group', { name: 'Account' });
      await u.click(within(account).getByRole('button', { name: 'Log in' }));
      expect(onLogin).toHaveBeenCalledTimes(1);
    });
  });
});
