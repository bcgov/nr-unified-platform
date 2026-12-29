import type { ProgramLink } from '../types';
import haz from '../assets/programs/haz.png';
import ipm from '../assets/programs/ipm.png';
import ori from '../assets/programs/ori.png';
import srs from '../assets/programs/srs.png';

/** Program areas in the left rail. SITE and CATS are both part of Site Remediation Services. */
export type PlatformProgramId = 'srs' | 'ipm' | 'ori' | 'haz';

/** The program the SRS apps (SITE and CATS) belong to. */
export const SRS_PROGRAM_ID: PlatformProgramId = 'srs';

/**
 * The left-rail programs from the design: Site Remediation Services, then the other program
 * areas. The others are not built yet, so they are disabled (muted, not links); their names
 * are the Figma codes until the full names are known.
 *
 * @param srsHref where the SRS icon goes: the current SRS app's entry page.
 */
export function platformPrograms(srsHref: string): ProgramLink[] {
  return [
    { id: 'srs', label: 'Site Remediation Services', href: srsHref, iconSrc: srs },
    { id: 'ipm', label: 'IPM', href: '#', iconSrc: ipm, disabled: true },
    { id: 'ori', label: 'ORI', href: '#', iconSrc: ori, disabled: true },
    { id: 'haz', label: 'HAZ', href: '#', iconSrc: haz, disabled: true },
  ];
}
