export interface PlatformTitleProps {
  title?: string;
}

/** Placeholder component for the A1 install check. */
export function PlatformTitle({ title = 'Environmental Protection Platform' }: PlatformTitleProps) {
  return <span className="srs-pnav__title">{title}</span>;
}
