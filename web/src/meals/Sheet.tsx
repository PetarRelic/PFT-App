import type { MouseEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useBack } from '../navigation/useBack';
import { useDialogFocus } from '../ui/useDialogFocus';

/** sheet: slides up from the bottom on a phone. popup: a card in the middle of the screen, closed by a tap beside it. */
export type SheetLayout = 'sheet' | 'popup';

interface SheetProps {
  title: string;
  onClose: () => void;
  layout?: SheetLayout;
  children: ReactNode;
}

const LAYOUTS: Record<SheetLayout, { backdrop: string; panel: string }> = {
  sheet: { backdrop: 'items-end sm:items-center', panel: 'motion-sheet max-h-[92dvh] pb-[max(env(safe-area-inset-bottom),20px)] rounded-t-card sm:rounded-card' },
  popup: { backdrop: 'items-center p-4', panel: 'motion-popup max-h-[88dvh] pb-5 rounded-card' },
};

/**
 * UI-7: a panel over the whole page (placed at the end of the page, so no bar of the screen below shows above it),
 * closed with its close button, Escape or Back (A11Y-4, MOT-2, ORG-6a). HOW-2: a popup also closes with a tap beside it.
 */
export function Sheet({ title, onClose, layout = 'sheet', children }: SheetProps) {
  const { t } = useTranslation();
  const { ref, onKeyDown } = useDialogFocus(onClose);
  useBack(onClose);
  const look = LAYOUTS[layout];

  function closeOnTapBeside(event: MouseEvent<HTMLDivElement>) {
    if (layout === 'popup' && event.target === event.currentTarget) {
      onClose();
    }
  }

  return createPortal(
    <div
      data-testid="sheet-backdrop"
      onClick={closeOnTapBeside}
      className={`motion-backdrop fixed inset-0 z-20 flex justify-center bg-black/45 ${look.backdrop}`}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={onKeyDown}
        className={`flex w-full max-w-xl flex-col gap-4 overflow-y-auto bg-bg px-5 pt-5 shadow-xl ${look.panel}`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl leading-tight font-bold">{title}</h2>
          <button type="button" aria-label={t('meals.close')} onClick={onClose} className="min-h-12 min-w-12 shrink-0 rounded-pill bg-surface-2 text-lg font-bold">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
