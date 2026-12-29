import type { ProgramLink } from '../types';

export interface ProgramRailProps {
  programs: ProgramLink[];
  currentProgram?: string;
  /** `rail`: the 60px left column. `menu`: a row in the small-screen menu. */
  variant?: 'rail' | 'menu';
  label?: string;
}

function ProgramIcon({ program }: { program: ProgramLink }) {
  if (program.iconSrc) {
    return <img className="srs-pnav__program-img" src={program.iconSrc} alt="" />;
  }
  if (program.icon != null) return <>{program.icon}</>;
  return (
    <span className="srs-pnav__program-initials" aria-hidden="true">
      {program.id.toUpperCase()}
    </span>
  );
}

/**
 * The program switcher: one icon per program area (SRS, …). Hidden when there is only one
 * program. Program links are plain `<a href>` (full page load); disabled programs are muted and
 * not links.
 */
export function ProgramRail({
  programs,
  currentProgram,
  variant = 'rail',
  label = 'Programs',
}: ProgramRailProps) {
  if (programs.length < 2) return null;
  const isRail = variant === 'rail';

  return (
    <nav
      className={isRail ? 'srs-pnav-rail' : 'srs-pnav__mobile-programs'}
      aria-label={isRail ? label : `${label} (menu)`}
    >
      <ul className={isRail ? 'srs-pnav-rail__list' : 'srs-pnav__list'}>
        {programs.map((program) => {
          const isCurrent = program.id === currentProgram && !program.disabled;
          const block = isRail ? 'srs-pnav-rail__link' : 'srs-pnav__program';
          const className = [
            block,
            isCurrent && `${block}--current`,
            program.disabled && `${block}--disabled`,
          ]
            .filter(Boolean)
            .join(' ');
          const content = (
            <>
              <ProgramIcon program={program} />
              {isRail ? (
                <>
                  <span className="srs-pnav__visually-hidden">
                    {program.disabled ? `${program.label} (not available yet)` : program.label}
                  </span>
                  <span className="srs-pnav__tooltip" aria-hidden="true">
                    {program.label}
                  </span>
                </>
              ) : (
                <span className="srs-pnav__label">
                  {program.label}
                  {program.disabled && (
                    <span className="srs-pnav__visually-hidden"> (not available yet)</span>
                  )}
                </span>
              )}
            </>
          );
          return (
            <li key={program.id}>
              {program.disabled ? (
                // Not a link until the program exists; aria-disabled keeps it announced as unavailable.
                <span className={className} aria-disabled="true">
                  {content}
                </span>
              ) : (
                <a
                  href={program.href}
                  className={className}
                  aria-current={isCurrent ? 'true' : undefined}
                >
                  {content}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
