import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Loaded } from './useLoaded';

interface LoadedCardProps<T> {
  loaded: Loaded<T>;
  onRetry: () => void;
  /** Height of the skeleton, the same as the card it stands for, so nothing jumps (HOME-01i, MOT-4). */
  skeletonClass: string;
  children: (value: T) => ReactNode;
}

/** HOME-01i, PERF-7: a card's skeleton while it loads, Try again when it failed, and the card once it is ready. */
export function LoadedCard<T>({ loaded, onRetry, skeletonClass, children }: LoadedCardProps<T>) {
  const { t } = useTranslation();
  if (loaded.status === 'ready') {
    return <>{children(loaded.value)}</>;
  }
  if (loaded.status === 'failed') {
    return (
      <div className="flex items-center justify-between gap-3 rounded-card bg-surface px-5 py-4">
        <p className="text-sm text-muted">{t('today.failed')}</p>
        <button type="button" onClick={onRetry} className="min-h-11 rounded-pill border border-line px-4 text-sm font-semibold">
          {t('today.retry')}
        </button>
      </div>
    );
  }
  return (
    <div role="status" aria-busy="true" aria-label={t('common.loading')} className={`skeleton flex items-center rounded-card bg-surface px-5 ${skeletonClass}`}>
      {loaded.slow && <p className="text-sm text-muted">{t('today.waking')}</p>}
    </div>
  );
}
