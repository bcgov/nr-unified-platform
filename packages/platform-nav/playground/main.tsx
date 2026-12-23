// The B.C. Design System font and tokens, as the apps load them; the package CSS reads the
// token variables (font family "BC Sans").
import '@bcgov/bc-sans/css/BC_Sans.css';
import '@bcgov/design-tokens/css/variables.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  PlatformIcon,
  PlatformLayout,
  resolvePlatformNav,
  type PlatformAppId,
  type ProgramLink,
  type RenderLink,
  UserMenu,
} from '../src';

// Placeholder programs: only SRS's full name is known; the others use their Figma codes.
// Icons from the Figma program rail (docs/design/program-rail.svg).
const PROGRAMS: ProgramLink[] = [
  {
    id: 'srs',
    label: 'Site Remediation Services',
    href: '?app=site&path=/search',
    iconSrc: '/programs/srs.png',
  },
  { id: 'ipm', label: 'IPM', href: '#ipm', iconSrc: '/programs/ipm.png' },
  { id: 'ori', label: 'ORI', href: '#ori', iconSrc: '/programs/ori.png' },
  { id: 'haz', label: 'HAZ', href: '#haz', iconSrc: '/programs/haz.png' },
];

// The design's top-bar utility icons (placeholders: they do nothing here).
const UTILITIES = [
  ['search', 'Search'],
  ['chart', 'Reports'],
  ['settings', 'Settings'],
  ['info', 'Help'],
  ['grid', 'App menu'],
] as const;

const TOKEN_ROLES = {
  'cats-internal-user': 'CATS internal',
  'cats-cssa-manager': 'CATS manager',
  'site-internal-user': 'SITE internal',
  'site-site-registrar': 'SITE registrar',
  'site-external-user': 'SITE client',
} as const;

function readQuery() {
  const q = new URLSearchParams(window.location.search);
  return {
    app: (q.get('app') === 'cats' ? 'cats' : 'site') as PlatformAppId,
    path: q.get('path') ?? '/search',
    roles: q.has('roles')
      ? (q.get('roles') ?? '').split(',').filter(Boolean)
      : ['cats-internal-user', 'site-internal-user', 'site-site-registrar'],
  };
}

function Playground() {
  const initial = readQuery();
  const [app, setApp] = useState<PlatformAppId>(initial.app);
  const [path, setPath] = useState(initial.path);
  const [roles, setRoles] = useState<string[]>(initial.roles);
  const [loggedIn, setLoggedIn] = useState(true);
  const [showNotImplemented, setShowNotImplemented] = useState(true);
  // Ids of apps and links to hide, as an app would read them from an env var.
  const [hidden, setHidden] = useState('');

  const nav = resolvePlatformNav({
    currentApp: app,
    tokenRoles: roles,
    urls: { cats: '?app=cats&path=/', site: '?app=site&path=/search' },
    // Where each app's router paths start, for links to another app's pages.
    appBaseUrls: { cats: '?app=cats&path=', site: '?app=site&path=' },
    roleConfig: { catsManager: 'cats-cssa-manager' },
    hidden,
  });

  // Stand-in for a router link: updates state instead of loading a page.
  const renderLink: RenderLink = (item, props) => (
    <a
      {...props}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        setPath(item.href);
        props.onClick?.(event);
      }}
    />
  );

  const toggleRole = (role: string) =>
    setRoles((current) =>
      current.includes(role) ? current.filter((r) => r !== role) : [...current, role],
    );

  return (
    <PlatformLayout
      currentApp={app}
      programs={PROGRAMS}
      currentProgram="srs"
      apps={nav.apps}
      sections={nav.sections}
      userRoles={nav.userRoles}
      activePath={path}
      renderLink={renderLink}
      showNotImplemented={showNotImplemented}
      logoSrc="/bc-logo.png"
      utilities={UTILITIES.map(([icon, label]) => (
        <button key={icon} type="button" className="util" aria-label={label} title={label}>
          <PlatformIcon name={icon} />
        </button>
      ))}
      account={
        <UserMenu
          user={loggedIn ? { name: 'Jane Doe', email: 'jane.doe@example.com' } : null}
          onLogin={() => setLoggedIn(true)}
          onLogout={() => setLoggedIn(false)}
        />
      }
    >
      <div className="controls">
        <fieldset>
          <legend>Current app</legend>
          {(['site', 'cats'] as const).map((id) => (
            <label key={id}>
              <input type="radio" checked={app === id} onChange={() => setApp(id)} /> {id}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Token roles</legend>
          {Object.entries(TOKEN_ROLES).map(([role, label]) => (
            <label key={role}>
              <input
                type="checkbox"
                checked={roles.includes(role)}
                onChange={() => toggleRole(role)}
              />{' '}
              {label}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Path</legend>
          <input value={path} onChange={(e) => setPath(e.target.value)} />
        </fieldset>
        <fieldset>
          <legend>Not implemented</legend>
          <label>
            <input
              type="checkbox"
              checked={showNotImplemented}
              onChange={(e) => setShowNotImplemented(e.target.checked)}
            />{' '}
            Show
          </label>
        </fieldset>
        <fieldset>
          <legend>Hidden (ids)</legend>
          <input
            value={hidden}
            placeholder="billing,my-work"
            onChange={(e) => setHidden(e.target.value)}
          />
        </fieldset>
        <fieldset>
          <legend>Session</legend>
          <label>
            <input
              type="checkbox"
              checked={loggedIn}
              onChange={(e) => setLoggedIn(e.target.checked)}
            />{' '}
            Logged in
          </label>
        </fieldset>
      </div>
      <div className="page">
        <p>
          primaryRole: <code>{nav.primaryRole}</code> · userRoles:{' '}
          <code>{nav.userRoles.join(', ') || '—'}</code> · hasAccess:{' '}
          <code>{String(nav.hasAccess)}</code> · showPlatformNav:{' '}
          <code>{String(nav.showPlatformNav)}</code>
        </p>
      </div>
    </PlatformLayout>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
);
