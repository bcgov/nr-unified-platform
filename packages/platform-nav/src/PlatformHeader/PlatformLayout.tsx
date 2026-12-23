import type { ReactNode } from 'react';
import { PlatformHeader, type PlatformHeaderProps } from './PlatformHeader';
import { ProgramRail } from './ProgramRail';

export interface PlatformLayoutProps extends PlatformHeaderProps {
  children: ReactNode;
  /** id of the main region, the skip link's target. */
  mainId?: string;
}

/**
 * Page frame for platform apps: skip link, `PlatformHeader`, the program rail on the left
 * and the app's content in `<main>`.
 */
export function PlatformLayout({
  children,
  mainId = 'main-content',
  ...header
}: PlatformLayoutProps) {
  const programs = header.programs ?? [];
  return (
    <div className="srs-pnav-layout">
      <a className="srs-pnav-layout__skip" href={`#${mainId}`}>
        Skip to main content
      </a>
      <PlatformHeader {...header} />
      <div
        className={
          programs.length > 1
            ? 'srs-pnav-layout__body srs-pnav-layout__body--with-rail'
            : 'srs-pnav-layout__body'
        }
      >
        <ProgramRail programs={programs} currentProgram={header.currentProgram} />
        <main id={mainId} className="srs-pnav-layout__main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
