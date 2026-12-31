export type NavIconProps = { className?: string };

/** Rising Sun on Horizon — Today primary tab icon (Baseline Signature). */
export function NavTodayIcon({ className }: NavIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path className="nav-icon-duo" d="M5.5 15a4.5 4.5 0 0 1 9 0Z" stroke="none" />
      <line x1="2.5" y1="15" x2="17.5" y2="15" />
      <path d="M5.5 15a4.5 4.5 0 0 1 9 0" />
      <line x1="10" y1="4.2" x2="10" y2="6.8" />
      <line x1="4.8" y1="7.2" x2="6.4" y2="8.8" />
      <line x1="15.2" y1="7.2" x2="13.6" y2="8.8" />
    </svg>
  );
}

/** Daily Cadence Wave — Protocols primary tab icon (Baseline Signature). */
export function NavProtocolsIcon({ className }: NavIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        className="nav-icon-duo"
        d="M2.5 14.5C5.2 14.5 6.8 6.5 10 6.5C13.2 6.5 14.8 14.5 17.5 14.5Z"
        stroke="none"
      />
      <line x1="2.5" y1="14.5" x2="17.5" y2="14.5" strokeOpacity={0.35} />
      <path d="M2.5 14.5C5.2 14.5 6.8 6.5 10 6.5C13.2 6.5 14.8 14.5 17.5 14.5" />
      <circle cx="10" cy="6.5" r="1.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Mini Bodygraph Diamond — Chart primary tab icon (Baseline Signature). */
export function NavChartIcon({ className }: NavIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="10,2.5 17,10 10,17.5 3,10" />
      <path d="M10 2.5V6.5M10 13.5V17.5" strokeOpacity={0.45} />
      <polygon className="nav-icon-duo" points="10,6.5 13.5,10 10,13.5 6.5,10" />
    </svg>
  );
}

/** Overlapping Orbits — Soul primary tab icon (Baseline Signature). */
export function NavSoulIcon({ className }: NavIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        className="nav-icon-duo"
        d="M10 5.97a4.8 4.8 0 0 1 0 8.06a4.8 4.8 0 0 1 0-8.06Z"
        stroke="none"
      />
      <circle cx="7.4" cy="10" r="4.8" />
      <circle cx="12.6" cy="10" r="4.8" />
    </svg>
  );
}
