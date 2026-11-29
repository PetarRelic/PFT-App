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
