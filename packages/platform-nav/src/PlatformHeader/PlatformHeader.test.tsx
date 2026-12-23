import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axeViolations } from '../test-utils/axe';
import type { AppLink, NavItem, RenderLink } from '../types';
import { PlatformHeader, type PlatformHeaderProps } from './PlatformHeader';

const bothApps: AppLink[] = [
  { id: 'site', label: 'SITE', href: 'https://epp.example/site/' },
  { id: 'cats', label: 'CATS', href: 'https://epp.example/cats/' },
];

const catsSections: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  { id: 'applications', label: 'All Applications', href: '/applications' },
  {
    id: 'manage',
    label: 'Manage',
    href: '/people',
    children: [
      { id: 'people', label: 'People', href: '/people' },
      { id: 'staff', label: 'Staff', href: '/staff', requiredRoles: ['manager'] },
    ],
  },
];

function renderHeader(props: Partial<PlatformHeaderProps> = {}) {
  return render(
    <PlatformHeader
      currentApp="cats"
      apps={bothApps}
      sections={catsSections}
      userRoles={['internal']}
      activePath="/dashboard"
      logoSrc="/logo.svg"
      {...props}
    />,
  );
}

const sectionsNav = () => screen.getByRole('navigation', { name: 'CATS sections' });

describe('PlatformHeader', () => {
  it('shows the platform title and logo, linked to home', () => {
    renderHeader({ homeHref: '/home' });
    const brand = screen.getByRole('link', {
      name: 'Government of British Columbia Environmental Protection Platform',
    });
    expect(brand).toHaveAttribute('href', '/home');
    expect(within(brand).getByRole('img')).toHaveAttribute('alt', 'Government of British Columbia');
  });

  describe('app switcher', () => {
    it('links to every app with a real href and marks the current one', () => {
      renderHeader();
      const switcher = screen.getByRole('navigation', { name: 'Applications' });
      const site = within(switcher).getByRole('link', { name: 'SITE' });
      const cats = within(switcher).getByRole('link', { name: 'CATS' });
      expect(site).toHaveAttribute('href', 'https://epp.example/site/');
      expect(site).not.toHaveAttribute('aria-current');
      expect(cats).toHaveAttribute('aria-current', 'true');
    });

    it('shows only the app name when the user can use one app', () => {
      renderHeader({ apps: [bothApps[1]] });
      expect(screen.queryByRole('navigation', { name: 'Applications' })).toBeNull();
      expect(screen.getByTestId('srs-pnav-current-app')).toHaveTextContent('CATS');
    });

    it('never routes app links through renderLink', () => {
      const renderLink = vi.fn<RenderLink>((_item, props) => <a {...props} />);
      renderHeader({ renderLink });
      const routed = renderLink.mock.calls.map(([item]) => item.href);
      expect(routed).not.toContain('https://epp.example/site/');
      expect(routed).toEqual(['/dashboard', '/applications', '/people']);
    });
  });

  describe('role filter', () => {
    it('hides Staff from non-managers', () => {
      renderHeader({ activePath: '/people' });
      expect(screen.getByRole('link', { name: 'People' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Staff' })).toBeNull();
    });

    it('shows Staff to managers', () => {
      renderHeader({ activePath: '/people', userRoles: ['internal', 'manager'] });
      expect(screen.getByRole('link', { name: 'Staff' })).toHaveAttribute('href', '/staff');
    });
  });

  describe('active section', () => {
    it('marks the matching section as the current page', () => {
      renderHeader({ activePath: '/applications/42' });
      const link = within(sectionsNav()).getByRole('link', { name: 'All Applications' });
      expect(link).toHaveAttribute('aria-current', 'page');
      expect(within(sectionsNav()).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
        'aria-current',
      );
    });

    it('shows the sub-navigation for the active section and marks the current page', () => {
      renderHeader({ activePath: '/staff', userRoles: ['manager'] });
      expect(within(sectionsNav()).getByRole('link', { name: 'Manage' })).toHaveAttribute(
        'aria-current',
        'true',
      );
      const sub = screen.getByRole('navigation', { name: 'Manage pages' });
      expect(within(sub).getByRole('link', { name: 'Staff' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(within(sub).getByRole('link', { name: 'People' })).not.toHaveAttribute('aria-current');
    });

    it('shows no sub-navigation when the active section has no pages', () => {
      renderHeader({ activePath: '/dashboard' });
      expect(screen.queryByRole('navigation', { name: /pages$/ })).toBeNull();
    });

    it('marks nothing when the path matches no section', () => {
      const { container } = renderHeader({ activePath: '/somewhere-else' });
      expect(container.querySelector('[aria-current="page"]')).toBeNull();
    });
  });

  it('renders every item as a link with an href, so it can open in a new tab', async () => {
    const user = userEvent.setup();
    const { container } = renderHeader({ activePath: '/people', userRoles: ['manager'] });
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const links = container.querySelectorAll('.srs-pnav a');
    expect(links.length).toBeGreaterThan(10);
    links.forEach((link) => expect(link.getAttribute('href')).toBeTruthy());
  });

  it('shows badges next to the label', () => {
    renderHeader({
      sections: [{ id: 'cart', label: 'Cart', href: '/site/cart', badge: 3 }],
    });
    expect(screen.getByRole('link', { name: 'Cart 3' })).toBeInTheDocument();
  });

  it('renders the utilities slot', () => {
    renderHeader({ utilities: <button type="button">Account</button> });
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument();
  });

  it('uses renderLink output for in-app links', () => {
    const renderLink: RenderLink = (item, props) => <a data-router={item.id} {...props} />;
    renderHeader({ renderLink });
    expect(within(sectionsNav()).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'data-router',
      'dashboard',
    );
  });

  describe('mobile menu', () => {
    it('opens and closes with the menu button', async () => {
      const user = userEvent.setup();
      renderHeader();
      const button = screen.getByRole('button', { name: 'Menu' });
      expect(button).toHaveAttribute('aria-expanded', 'false');

      await user.click(button);
      expect(button).toHaveAttribute('aria-expanded', 'true');
      const menu = screen.getByRole('navigation', { name: 'CATS sections (menu)' });
      expect(menu.closest('[id]')).toHaveAttribute('id', button.getAttribute('aria-controls'));
      expect(within(menu).getByRole('link', { name: 'People' })).toBeInTheDocument();

      await user.click(button);
      expect(screen.queryByRole('navigation', { name: 'CATS sections (menu)' })).toBeNull();
    });

    it('closes on Escape and returns focus to the menu button', async () => {
      const user = userEvent.setup();
      renderHeader();
      const button = screen.getByRole('button', { name: 'Menu' });
      await user.click(button);
      await user.tab();
      await user.keyboard('{Escape}');
      expect(button).toHaveAttribute('aria-expanded', 'false');
      expect(button).toHaveFocus();
    });

    it('closes when a link is followed', async () => {
      const user = userEvent.setup();
      const renderLink: RenderLink = (_item, props) => (
        <a
          {...props}
          onClick={(e) => {
            e.preventDefault();
            props.onClick?.(e);
          }}
        />
      );
      renderHeader({ renderLink });
      await user.click(screen.getByRole('button', { name: 'Menu' }));
      const menu = screen.getByRole('navigation', { name: 'CATS sections (menu)' });
      await user.click(within(menu).getByRole('link', { name: 'All Applications' }));
      expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });
  });

  it('follows a logical keyboard order', async () => {
    const user = userEvent.setup();
    renderHeader({ utilities: <button type="button">Account</button> });
    const order = [
      screen.getByRole('link', { name: /Environmental Protection Platform/ }),
      screen.getByRole('link', { name: 'SITE' }),
      screen.getByRole('link', { name: 'CATS' }),
      screen.getByRole('button', { name: 'Account' }),
      screen.getByRole('button', { name: 'Menu' }),
      within(sectionsNav()).getByRole('link', { name: 'Dashboard' }),
      within(sectionsNav()).getByRole('link', { name: 'All Applications' }),
      within(sectionsNav()).getByRole('link', { name: 'Manage' }),
    ];
    for (const element of order) {
      await user.tab();
      expect(element).toHaveFocus();
    }
  });

  describe('accessibility', () => {
    it('has no axe violations with the sub-navigation shown', async () => {
      const { container } = renderHeader({ activePath: '/staff', userRoles: ['manager'] });
      expect(await axeViolations(container)).toEqual([]);
    });

    it('has no axe violations with the mobile menu open', async () => {
      const user = userEvent.setup();
      const { container } = renderHeader();
      await user.click(screen.getByRole('button', { name: 'Menu' }));
      expect(await axeViolations(container)).toEqual([]);
    });

    it('has no axe violations in the single-app view', async () => {
      const { container } = renderHeader({ apps: [bothApps[1]] });
      expect(await axeViolations(container)).toEqual([]);
    });
  });
});

describe('mobile active state', () => {
  it('marks the current page in the menu with the block modifier class', async () => {
    const user = userEvent.setup();
    render(
      <PlatformHeader
        currentApp="cats"
        apps={bothApps}
        sections={catsSections}
        userRoles={['manager']}
        activePath="/staff"
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const menu = screen.getByRole('navigation', { name: 'CATS sections (menu)' });
    const staff = within(menu).getByRole('link', { name: 'Staff' });
    expect(staff).toHaveAttribute('aria-current', 'page');
    expect(staff).toHaveClass('srs-pnav__mobile-link--active');
    expect(staff.className).not.toMatch(/--child--active/);
  });
});
