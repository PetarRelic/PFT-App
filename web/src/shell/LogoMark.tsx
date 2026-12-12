import { LOGO_GRID, PLATE, STEM } from './logoMark';

interface LogoMarkProps {
  size?: number;
}

/** BRAND-1, BRAND-2: the stem takes the ink colour and the plate the accent, so the mark follows the theme. */
export function LogoMark({ size = 28 }: LogoMarkProps) {
  return (
    <svg className="shrink-0" width={size} height={size} viewBox={`0 0 ${LOGO_GRID} ${LOGO_GRID}`} aria-hidden="true">
      <rect x={STEM.x} y={STEM.y} width={STEM.width} height={STEM.height} rx={STEM.width / 2} fill="currentColor" />
      <circle
        cx={PLATE.cx}
        cy={PLATE.cy}
        r={PLATE.r}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth={PLATE.thickness}
      />
    </svg>
  );
}
