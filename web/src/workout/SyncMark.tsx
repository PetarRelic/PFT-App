import { useTranslation } from 'react-i18next';
import type { SyncStatus } from './workoutSync';

const styles: Record<SyncStatus, string> = {
  open: 'bg-surface-2 text-muted',
  pending: 'bg-tint text-ink',
  saved: 'bg-good text-bg',
  refused: 'bg-accent text-accent-ink',
};

/** WRK-3, WRK-4: where the workout is: on this phone, waiting to sync, saved, or refused. */
export function SyncMark({ status }: { status: SyncStatus | undefined }) {
  const { t } = useTranslation();
  if (!status) {
    return null;
  }
  return (
    <span role="status" className={`rounded-pill px-3 py-1.5 text-xs font-semibold ${styles[status]}`}>
      {t(`gym.sync.${status}`)}
    </span>
  );
}
