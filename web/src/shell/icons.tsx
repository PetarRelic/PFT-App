const strokeIcon = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function MoonIcon() {
  return (
    <svg {...strokeIcon}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

export function SunIcon() {
  return (
    <svg {...strokeIcon}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

const RING_RADIUS = 34;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_SHARE = 0.18;

export function ProgressRing() {
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true" className="shrink-0">
      <circle cx="44" cy="44" r={RING_RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="10" />
      <circle
        cx="44"
        cy="44"
        r={RING_RADIUS}
        fill="none"
        className="stroke-accent"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${RING_CIRCUMFERENCE * RING_SHARE} ${RING_CIRCUMFERENCE}`}
        transform="rotate(-90 44 44)"
      />
    </svg>
  );
}

/** LOOK-4: one stroke style for every icon, sized by the caller. */
function StrokeIcon({ size = 20, children }: { size?: number; children: React.ReactNode }) {
  return (
    <svg {...strokeIcon} width={size} height={size}>
      {children}
    </svg>
  );
}

export function CheckIcon({ size }: { size?: number }) {
  return (
    <StrokeIcon size={size}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </StrokeIcon>
  );
}

export function PlayIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  );
}

export function TodayIcon({ size }: { size?: number }) {
  return (
    <StrokeIcon size={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </StrokeIcon>
  );
}

export function PlanIcon({ size }: { size?: number }) {
  return (
    <StrokeIcon size={size}>
      <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
    </StrokeIcon>
  );
}

export function MealsIcon({ size }: { size?: number }) {
  return (
    <StrokeIcon size={size}>
      <path d="M4 11h16a8 8 0 0 1-16 0z" />
      <path d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4" />
    </StrokeIcon>
  );
}

export function ProgressIcon({ size }: { size?: number }) {
  return (
    <StrokeIcon size={size}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </StrokeIcon>
  );
}

export function ProfileIcon({ size }: { size?: number }) {
  return (
    <StrokeIcon size={size}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </StrokeIcon>
  );
}
