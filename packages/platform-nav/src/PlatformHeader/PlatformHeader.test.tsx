import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CATS_SECTIONS } from '../config/catsNav';
import { SITE_SECTIONS } from '../config/siteNav';
import { axeViolations } from '../test-utils/axe';
import type { AppLink, NavItem, ProgramLink, RenderLink } from '../types';
import { PlatformHeader, type PlatformHeaderProps } from './PlatformHeader';
import { PlatformLayout } from './PlatformLayout';

const bothApps: AppLink[] = [
  { id: 'site', label: 'Site Registry', href: 'https://epp.example/site/' },
  { id: 'cats', label: 'Applications', href: 'https://epp.example/cats/' },
  { id: 'billing', label: 'Billing', href: 'https://epp.example/billing/' },
];

const programs: ProgramLink[] = [
  { id: 'srs', label: 'Site Remediation Services', href: 'https://epp.example/srs/' },
  { id: 'ipm', label: 'Program two', href: 'https://epp.example/ipm/' },
];

const siteSections: NavItem[] = [...SITE_SECTIONS];

function renderHeader(props: Partial<PlatformHeaderProps> = {}) {
  return render(
    <PlatformHeader
      currentApp="site"
      apps={bothApps}
      sections={siteSections}
      userRoles={['sr']}
      activePath="/search"
      logoSrc="/logo.svg"
      {...props}
    />,
  );
}

const appsNav = () => screen.getByRole('navigation', { name: 'Applications' });
/** Link labels in the Applications navigation, in reading order. */
const linkLabels = () =>
  within(appsNav())
    .getAllByRole('link')
    .map((link) => link.textContent);
const menuAppsNav = () => screen.getByRole('navigation', { name: 'Applications (menu)' });

/** CATS Manage as resolvePlatformNav returns it in SITE: another app's link, with its full URL. */
const catsManage: NavItem = {
  ...CATS_SECTIONS[0],
  app: 'cats',
  href: 'https://epp.example/cats/people',
};

describe('PlatformHeader', () => {
  it('shows the platform title and logo, linked to home', () => {
    renderHeader({ homeHref: '/home' });
    const brand = screen.getByRole('link', {
      name: 'Government of British Columbia Environmental Protection Platform',
    });
    expect(brand).toHaveAttribute('href', '/home');
  });

  describe('second row', () => {
    it('links to every app with a real href and marks the current one', () => {
      renderHeader();
      const site = within(appsNav()).getByRole('link', { name: 'Site Registry' });
      const cats = within(appsNav()).getByRole('link', { name: 'Applications' });
      expect(site).toHaveAttribute('href', 'https://epp.example/site/');
      expect(site).toHaveAttribute('aria-current', 'true');
      expect(cats).toHaveAttribute('href', 'https://epp.example/cats/');
      expect(cats).not.toHaveAttribute('aria-current');
    });

    it("shows each app's links right after its tab, in the app's list item", () => {
      renderHeader();
      expect(linkLabels()).toEqual(['Site Registry', 'SR Approvals', 'Applications', 'Billing']);
      const approvals = within(appsNav()).getByRole('link', { name: 'SR Approvals' });
      expect(approvals).toHaveAttribute('href', '/review');
      const siteItem = within(appsNav()).getByRole('link', { name: 'Site Registry' }).closest('li');
      expect(siteItem).toContainElement(approvals);
    });

    it("shows other apps' links too, as plain links that are never current", () => {
      const renderLink = vi.fn<RenderLink>((_item, props) => <a {...props} data-router="" />);
      renderHeader({
        sections: [catsManage, ...siteSections],
        // Manage also counts for /person, but only the current app's links can be current.
        activePath: '/person/42',
        renderLink,
      });
      // Grouped under their own app, whatever order they come in.
      expect(linkLabels()).toEqual([
        'Site Registry',
        'SR Approvals',
        'Applications',
        'Manage',
        'Billing',
      ]);
      const manage = within(appsNav()).getByRole('link', { name: 'Manage' });
      expect(manage).toHaveAttribute('href', 'https://epp.example/cats/people');
      expect(manage).not.toHaveAttribute('aria-current');
      expect(manage).not.toHaveAttribute('data-router');
      expect(renderLink.mock.calls.map(([item]) => item.id)).toEqual(['sr-approvals']);
    });

    it("does not filter other apps' links by this app's roles", () => {
      renderHeader({
        currentApp: 'cats',
        sections: [
          { ...siteSections[0], app: 'site', href: 'https://epp.example/site/review' },
          { ...CATS_SECTIONS[0], app: 'cats' },
        ],
        userRoles: ['internal'],
        activePath: '/people',
      });
      expect(linkLabels()).toEqual([
        'Site Registry',
        'SR Approvals',
        'Applications',
        'Manage',
        'Billing',
      ]);
      expect(within(appsNav()).getByRole('link', { name: 'Manage' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    it('leaves out links of an app that is not shown', () => {
      renderHeader({ apps: [bothApps[0]], sections: [...siteSections, catsManage] });
      expect(linkLabels()).toEqual(['Site Registry', 'SR Approvals']);
    });

    it('leaves out hidden apps and links, but never the current app', () => {
      renderHeader({
        apps: [{ ...bothApps[0], hidden: true }, bothApps[1], { ...bothApps[2], hidden: true }],
        sections: [{ ...siteSections[0], hidden: true }],
      });
      expect(linkLabels()).toEqual(['Site Registry', 'Applications']);
    });

    it('shows not-implemented apps and links by default', () => {
      renderHeader({
        apps: [bothApps[0], bothApps[1], { ...bothApps[2], notImplemented: true }],
        sections: [{ ...siteSections[0], notImplemented: true }],
      });
      expect(within(appsNav()).getByRole('link', { name: 'Billing' })).toBeInTheDocument();
      expect(within(appsNav()).getByRole('link', { name: 'SR Approvals' })).toBeInTheDocument();
    });

    it('hides not-implemented items with showNotImplemented off, but never the current app', () => {
      renderHeader({
        apps: [
          { ...bothApps[0], notImplemented: true },
          bothApps[1],
          { ...bothApps[2], notImplemented: true },
        ],
        sections: [{ ...siteSections[0], notImplemented: true }, catsManage],
        showNotImplemented: false,
      });
      expect(linkLabels()).toEqual(['Site Registry', 'Applications', 'Manage']);
    });

    it('hides links the user lacks the role for', () => {
      renderHeader({ userRoles: ['internal'] });
      expect(screen.queryByRole('link', { name: 'SR Approvals' })).toBeNull();
    });

    it('marks the current page, including the pages a link stands for', () => {
      renderHeader({
        currentApp: 'cats',
        sections: [...CATS_SECTIONS],
        userRoles: ['internal'],
        activePath: '/person/42',
      });
      const manage = within(appsNav()).getByRole('link', {
        name: 'Manage',
      });
      expect(manage).toHaveAttribute('href', '/people');
      expect(manage).toHaveAttribute('aria-current', 'page');
      expect(manage).toHaveClass('srs-pnav__section', 'srs-pnav__section--active');
      expect(within(appsNav()).getByRole('link', { name: 'Applications' })).toHaveClass(
        'srs-pnav__app--current',
        'srs-pnav__app--section-active',
      );
    });

    it('marks no link on the app home page', () => {
      renderHeader({ activePath: '/search' });
      expect(within(appsNav()).getByRole('link', { name: 'SR Approvals' })).not.toHaveAttribute(
        'aria-current',
      );
      expect(within(appsNav()).getByRole('link', { name: 'Site Registry' })).not.toHaveClass(
        'srs-pnav__app--section-active',
      );
    });

    it('still shows the current app when the user has only one', () => {
      renderHeader({ apps: [bothApps[0]] });
      expect(within(appsNav()).getByRole('link', { name: 'Site Registry' })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    it('renders no second row without apps', () => {
      const { container } = renderHeader({ apps: [] });
      expect(screen.queryByRole('navigation', { name: 'Applications' })).toBeNull();
      expect(container.querySelector('.srs-pnav__subheader')).toBeNull();
    });

    it('uses renderLink for in-app links only', () => {
      const renderLink = vi.fn<RenderLink>((_item, props) => <a {...props} data-router="" />);
      renderHeader({ renderLink });
      expect(renderLink).toHaveBeenCalledTimes(1);
      expect(renderLink.mock.calls[0][0].id).toBe('sr-approvals');
      expect(within(appsNav()).getByRole('link', { name: 'SR Approvals' })).toHaveAttribute(
        'data-router',
      );
      expect(within(appsNav()).getByRole('link', { name: 'Applications' })).not.toHaveAttribute(
        'data-router',
      );
    });

    it('reads a badge as part of the link name', () => {
      renderHeader({ sections: [{ ...siteSections[0], badge: 3 }] });
      expect(within(appsNav()).getByRole('link', { name: 'SR Approvals 3' })).toBeInTheDocument();
    });
  });

  it('renders the utilities slot', () => {
    renderHeader({ utilities: <button type="button">Account</button> });
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument();
  });

  it('renders every link with an href, so it can open in a new tab', async () => {
    const user = userEvent.setup();
    const { container } = renderHeader({ programs, currentProgram: 'srs' });
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const links = container.querySelectorAll('.srs-pnav a');
    expect(links.length).toBeGreaterThan(8);
    links.forEach((link) => expect(link.getAttribute('href')).toBeTruthy());
  });

  describe('mobile menu', () => {
    it('opens with programs, and the apps with their links, and closes again', async () => {
      const user = userEvent.setup();
      renderHeader({ programs, currentProgram: 'srs', activePath: '/review' });
      const button = screen.getByRole('button', { name: 'Menu' });
      expect(button).toHaveAttribute('aria-expanded', 'false');

      await user.click(button);
      expect(button).toHaveAttribute('aria-expanded', 'true');
      const menu = screen.getByRole('navigation', { name: 'Applications (menu)' });
      expect(menu.closest('[id]')).toHaveAttribute('id', button.getAttribute('aria-controls'));
      const approvals = within(menu).getByRole('link', { name: 'SR Approvals' });
      expect(approvals).toHaveAttribute('aria-current', 'page');
      expect(approvals).toHaveClass('srs-pnav__mobile-link--active');
      expect(within(menu).getByRole('link', { name: 'Site Registry' })).toHaveAttribute(
        'aria-current',
        'true',
      );
      expect(
        within(screen.getByRole('navigation', { name: 'Programs (menu)' })).getByRole('link', {
          name: 'Site Remediation Services',
        }),
      ).toHaveAttribute('aria-current', 'true');

      await user.click(button);
      expect(screen.queryByRole('navigation', { name: 'Applications (menu)' })).toBeNull();
    });

    it('repeats the utilities at the end of the menu', async () => {
      const user = userEvent.setup();
      renderHeader({ utilities: <button type="button">Account</button> });
      await user.click(screen.getByRole('button', { name: 'Menu' }));
      const copies = screen.getAllByRole('button', { name: 'Account' });
      expect(copies).toHaveLength(2);
      expect(copies[1].closest('.srs-pnav__mobile-utilities')).not.toBeNull();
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
      await user.click(
        within(menuAppsNav()).getByRole('link', {
          name: 'SR Approvals',
        }),
      );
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
      screen.getByRole('button', { name: 'Account' }),
      screen.getByRole('button', { name: 'Menu' }),
      within(appsNav()).getByRole('link', { name: 'Site Registry' }),
      within(appsNav()).getByRole('link', { name: 'SR Approvals' }),
      within(appsNav()).getByRole('link', { name: 'Applications' }),
      within(appsNav()).getByRole('link', { name: 'Billing' }),
    ];
    for (const element of order) {
      await user.tab();
      expect(element).toHaveFocus();
    }
  });

  describe('accessibility', () => {
    it('has no axe violations on desktop', async () => {
      const { container } = renderHeader({ activePath: '/review' });
      expect(await axeViolations(container)).toEqual([]);
    });

    it('has no axe violations with the mobile menu open', async () => {
      const user = userEvent.setup();
      const { container } = renderHeader({ programs, currentProgram: 'srs' });
      await user.click(screen.getByRole('button', { name: 'Menu' }));
      expect(await axeViolations(container)).toEqual([]);
    });
  });
});

describe('PlatformLayout', () => {
  function renderLayout(props: Partial<PlatformHeaderProps> = {}) {
    return render(
      <PlatformLayout
        currentApp="site"
        apps={bothApps}
        sections={[]}
        userRoles={[]}
        programs={programs}
        currentProgram="srs"
        {...props}
      >
        <h1>Page</h1>
      </PlatformLayout>,
    );
  }

  it('renders a skip link, the header, the program rail and main content', () => {
    renderLayout();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    const rail = screen.getByRole('navigation', { name: 'Programs' });
    const srs = within(rail).getByRole('link', { name: 'Site Remediation Services' });
    expect(srs).toHaveAttribute('href', 'https://epp.example/srs/');
    expect(srs).toHaveAttribute('aria-current', 'true');
    expect(within(rail).getByRole('link', { name: 'Program two' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'Page' }),
    );
  });

  it('shows image icons with empty alt, and the id when there is no icon', () => {
    renderLayout({
      programs: [{ ...programs[0], iconSrc: '/srs.png' }, { ...programs[1] }],
    });
    const rail = screen.getByRole('navigation', { name: 'Programs' });
    expect(rail.querySelector('img')).toHaveAttribute('alt', '');
    expect(within(rail).getByText('IPM')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows disabled programs muted and not as links', () => {
    renderLayout({
      programs: [programs[0], { ...programs[1], disabled: true }],
    });
    const rail = screen.getByRole('navigation', { name: 'Programs' });
    expect(within(rail).getAllByRole('link')).toHaveLength(1);
    const disabled = within(rail).getByText('Program two (not available yet)').parentElement;
    expect(disabled?.tagName).toBe('SPAN');
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    expect(disabled).toHaveClass('srs-pnav-rail__link--disabled');
  });

  it('never marks a disabled program current', () => {
    renderLayout({
      programs: [{ ...programs[0], disabled: true }, programs[1]],
    });
    const rail = screen.getByRole('navigation', { name: 'Programs' });
    expect(rail.querySelector('[aria-current]')).toBeNull();
  });

  it('hides the rail with only one program', () => {
    const { container } = renderLayout({ programs: [programs[0]] });
    expect(screen.queryByRole('navigation', { name: 'Programs' })).toBeNull();
    expect(container.querySelector('.srs-pnav-layout__body--with-rail')).toBeNull();
  });

  it('has no axe violations', async () => {
    const { container } = renderLayout();
    expect(await axeViolations(container)).toEqual([]);
  });
});
