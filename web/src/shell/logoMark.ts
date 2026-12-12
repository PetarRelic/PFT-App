/** BRAND-1: the "Plate P" mark on a 32 × 32 grid, shared by the header mark and checked against the favicon. */
export const LOGO_GRID = 32;

/** The P's stem: a fully rounded bar. */
export const STEM = { x: 5, y: 4, width: 6, height: 24 } as const;

/** The P's bowl: a weight plate drawn as a ring. */
export const PLATE = { cx: 18.5, cy: 12, r: 7, thickness: 5 } as const;
