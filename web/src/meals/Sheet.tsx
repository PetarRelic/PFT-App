import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** UI-7: a panel that slides up over the Meals screen, closed with its close button. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/45 sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[92dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-card bg-bg p-5 shadow-xl sm:rounded-card">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl leading-tight font-bold">{title}</h2>
          <button type="button" aria-label={t('meals.close')} onClick={onClose} className="min-h-11 min-w-11 shrink-0 rounded-pill bg-surface-2 text-lg font-bold">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
