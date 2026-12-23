import { useContext, useEffect, useId, useRef, useState } from 'react';
import { MenuPlacementContext } from './menuContext';

export interface PlatformUser {
  /** Display name from the token (`name` or `display_name`). */
  name: string;
  email?: string;
  /** Optional photo URL; initials are shown without one. */
  avatarSrc?: string;
}

export interface UserMenuProps {
  /** The logged-in user, or nothing when logged out. */
  user?: PlatformUser | null;
  /** Starts the login (for example `auth.signinRedirect()`). */
  onLogin?: () => void;
  /** Starts the logout (for example `auth.signoutRedirect()`). */
  onLogout?: () => void;
  loginLabel?: string;
  logoutLabel?: string;
}

/**
 * Initials for the avatar. Handles "First Last" and IDIR-style "Last, First MIN:EX" names.
 */
export function userInitials(name: string): string {
  const cleaned = name
    .split(/\s+/)
    .filter((part) => part && !part.includes(':'))
    .join(' ');
  const [last, first] = cleaned.includes(',') ? cleaned.split(',', 2) : [undefined, cleaned];
  const words = (first ?? '').trim().split(/\s+/).filter(Boolean);
  const firstInitial = words[0]?.[0] ?? '';
  const lastInitial = last
    ? (last.trim()[0] ?? '')
    : words.length > 1
      ? words[words.length - 1][0]
      : '';
  return (firstInitial + lastInitial).toUpperCase();
}

function Avatar({ user }: { user?: PlatformUser | null }) {
  return (
    <span
      className={
        user ? 'srs-pnav-user__avatar' : 'srs-pnav-user__avatar srs-pnav-user__avatar--anonymous'
      }
      aria-hidden="true"
    >
      {user?.avatarSrc ? (
        <img className="srs-pnav-user__img" src={user.avatarSrc} alt="" />
      ) : user ? (
        userInitials(user.name)
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      )}
    </span>
  );
}

/**
 * The logged-in user's avatar with a Log in / Log out menu, for the header's `account` slot.
 * It is a disclosure (button + panel), not an ARIA menu: Tab moves through the panel and
 * Escape or a click outside closes it. Inside the header's small-screen menu it shows the same
 * items inline instead: avatar, name and email, then Log in or Log out.
 */
export function UserMenu({
  user,
  onLogin,
  onLogout,
  loginLabel = 'Log in',
  logoutLabel = 'Log out',
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { inMenu, closeMenu } = useContext(MenuPlacementContext);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const act = (action?: () => void) => {
    setOpen(false);
    closeMenu?.();
    action?.();
  };

  const actionButton = (
    <button
      type="button"
      className="srs-pnav-user__action"
      onClick={() => act(user ? onLogout : onLogin)}
    >
      {user ? logoutLabel : loginLabel}
    </button>
  );

  if (inMenu) {
    return (
      <div className="srs-pnav-user srs-pnav-user--menu" role="group" aria-label="Account">
        {user && (
          <div className="srs-pnav-user__identity">
            <Avatar user={user} />
            <span className="srs-pnav-user__identity-text">
              <span className="srs-pnav-user__name">{user.name}</span>
              {user.email && <span className="srs-pnav-user__email">{user.email}</span>}
            </span>
          </div>
        )}
        {actionButton}
      </div>
    );
  }

  return (
    <div ref={root} className="srs-pnav-user">
      <button
        ref={button}
        type="button"
        className="srs-pnav-user__button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={user ? `Account: ${user.name}` : 'Account: not logged in'}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar user={user} />
      </button>
      {open && (
        <div id={panelId} className="srs-pnav-user__panel">
          {user && (
            <div className="srs-pnav-user__identity">
              <span className="srs-pnav-user__name">{user.name}</span>
              {user.email && <span className="srs-pnav-user__email">{user.email}</span>}
            </div>
          )}
          {actionButton}
        </div>
      )}
    </div>
  );
}
