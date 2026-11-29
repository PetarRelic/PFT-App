import { useTranslation } from 'react-i18next';
import type { ApiStatusView } from '../api/useApiStatus';

const statusText = {
  CHECKING: 'api.checking',
  UP: 'api.up',
  DOWN: 'api.down',
} as const satisfies Record<ApiStatusView, string>;

const dotColor = {
  CHECKING: 'bg-muted',
  UP: 'bg-good',
  DOWN: 'bg-accent',
} as const satisfies Record<ApiStatusView, string>;

export function ApiStatusBadge({ status }: { status: ApiStatusView }) {
  const { t } = useTranslation();

  return (
    <p
      role="status"
      className="inline-flex items-center gap-3 self-start rounded-pill bg-surface px-4 py-3 text-sm font-medium"
    >
      <span aria-hidden="true" className={`size-2.5 rounded-full ${dotColor[status]}`} />
      {t(statusText[status])}
    </p>
  );
}
