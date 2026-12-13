import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { moveCorner, type Corner, type CropBox } from './crop';

const CORNERS: readonly Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
/** A11Y: arrow keys move a corner by this part of the photo. */
const KEY_STEP = 0.02;
const KEY_MOVES: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -KEY_STEP, y: 0 },
  ArrowRight: { x: KEY_STEP, y: 0 },
  ArrowUp: { x: 0, y: -KEY_STEP },
  ArrowDown: { x: 0, y: KEY_STEP },
};

interface CropEditorProps {
  photoUrl: string;
  box: CropBox;
  onChange: (box: CropBox) => void;
}

/** SCN-1: the photo with a box whose corners I drag (or move with arrow keys) to hold only the table. */
export function CropEditor({ photoUrl, box, onChange }: CropEditorProps) {
  const { t } = useTranslation();
  const frame = useRef<HTMLDivElement>(null);

  function pointAt(event: PointerEvent) {
    const rect = frame.current?.getBoundingClientRect();
    return rect && rect.width > 0 ? { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height } : undefined;
  }

  function drag(corner: Corner, event: PointerEvent<HTMLButtonElement>) {
    if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      return;
    }
    const point = pointAt(event);
    if (point) {
      onChange(moveCorner(box, corner, point));
    }
  }

  function nudge(corner: Corner, event: KeyboardEvent) {
    const move = KEY_MOVES[event.key];
    if (!move) {
      return;
    }
    event.preventDefault();
    const x = corner.endsWith('Left') ? box.left : box.right;
    const y = corner.startsWith('top') ? box.top : box.bottom;
    onChange(moveCorner(box, corner, { x: x + move.x, y: y + move.y }));
  }

  return (
    <div ref={frame} className="relative touch-none overflow-hidden rounded-card bg-[#11110F] select-none">
      <img src={photoUrl} alt={t('scan.photo.alt')} className="block w-full" draggable={false} />
      <div
        aria-hidden="true"
        className="absolute rounded-sm border-2 border-accent shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
        style={{ left: percent(box.left), top: percent(box.top), width: percent(box.right - box.left), height: percent(box.bottom - box.top) }}
      />
      {CORNERS.map((corner) => (
        <button
          key={corner}
          type="button"
          aria-label={t(`scan.photo.corners.${corner}`)}
          onPointerDown={(event) => event.currentTarget.setPointerCapture?.(event.pointerId)}
          onPointerMove={(event) => drag(corner, event)}
          onKeyDown={(event) => nudge(corner, event)}
          className="absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-accent shadow-md"
          style={{ left: percent(corner.endsWith('Left') ? box.left : box.right), top: percent(corner.startsWith('top') ? box.top : box.bottom) }}
        />
      ))}
    </div>
  );
}

function percent(fraction: number): string {
  return `${fraction * 100}%`;
}
