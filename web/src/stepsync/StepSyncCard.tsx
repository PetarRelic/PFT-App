import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { StepSyncKeyStatus } from '../api/stepSyncTypes';
import { Button } from '../ui/Button';
import { StepSyncKeyDialog } from './StepSyncKeyDialog';
import { copyToClipboard, GUIDE_PATH, lastSyncText } from './stepSyncText';

export type StepSyncKeyApi = Pick<PftApi, 'getStepSyncKey' | 'createStepSyncKey' | 'revokeStepSyncKey'>;

interface StepSyncCardProps {
  api: StepSyncKeyApi;
  copy?: (text: string) => Promise<void>;
  now?: () => Date;
}

type Confirming = 'newKey' | 'revoke';

/** UI-11: my step sync key in Profile: create it, see the last sync, make a new one or revoke it (SYNC-01 to SYNC-04). */
export function StepSyncCard({ api, copy = copyToClipboard, now = () => new Date() }: StepSyncCardProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const [status, setStatus] = useState<StepSyncKeyStatus>();
  const [newKey, setNewKey] = useState<string>();
  const [confirming, setConfirming] = useState<Confirming>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => api.getStepSyncKey().then(setStatus), [api]);

  useEffect(() => {
    load().catch(() => setFailed(true));
  }, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    setConfirming(undefined);
    try {
      await action();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const create = () => run(async () => setNewKey((await api.createStepSyncKey()).key));
  const revoke = () => run(async () => {
    await api.revokeStepSyncKey();
    await load();
  });

  function closeDialog() {
    setNewKey(undefined);
    void load().catch(() => setFailed(true));
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-card bg-surface-2 p-5">
      <h2 id={titleId} className="font-display text-xl font-bold">
        {t('stepSync.card.title')}
      </h2>
      {status && !status.exists && (
        <>
          <p className="text-sm">{t('stepSync.card.intro')}</p>
          <Button disabled={busy} onClick={() => void create()}>
            {t('stepSync.card.create')}
          </Button>
        </>
      )}
      {status?.exists && (
        <KeyActions
          lastSync={<LastSyncLine lastUsedAt={status.lastUsedAt} now={now()} />}
          confirming={confirming}
          busy={busy}
          onAsk={setConfirming}
          onConfirm={() => void (confirming === 'revoke' ? revoke() : create())}
        />
      )}
      {failed && (
        <p role="alert" className="text-sm font-medium text-link">
          {t('common.unknownError')}
        </p>
      )}
      {newKey && <StepSyncKeyDialog stepSyncKey={newKey} copy={copy} onClose={closeDialog} />}
    </section>
  );
}

interface KeyActionsProps {
  lastSync: ReactNode;
  confirming?: Confirming;
  busy: boolean;
  onAsk: (confirming?: Confirming) => void;
  onConfirm: () => void;
}

/** SYNC-03, SYNC-04: a new key and Revoke each ask once before they act. */
function KeyActions({ lastSync, confirming, busy, onAsk, onConfirm }: KeyActionsProps) {
  const { t } = useTranslation();
  if (confirming) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">{t(confirming === 'revoke' ? 'stepSync.card.revokeConfirm' : 'stepSync.card.newKeyConfirm')}</p>
        <Button variant={confirming === 'revoke' ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>
          {t(confirming === 'revoke' ? 'stepSync.card.revokeYes' : 'stepSync.card.newKeyYes')}
        </Button>
        <Button variant="secondary" onClick={() => onAsk(undefined)}>
          {t('common.cancel')}
        </Button>
      </div>
    );
  }
  return (
    <>
      {lastSync}
      <a href={GUIDE_PATH} className="self-start text-sm font-semibold text-link underline">
        {t('stepSync.card.guide')}
      </a>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" className="min-h-11 px-4 text-sm" disabled={busy} onClick={() => onAsk('newKey')}>
          {t('stepSync.card.newKey')}
        </Button>
        <Button variant="danger" className="min-h-11 px-4 text-sm" disabled={busy} onClick={() => onAsk('revoke')}>
          {t('stepSync.card.revoke')}
        </Button>
      </div>
    </>
  );
}

/** SYNC-11a: "Last sync: today, 23:00", or never. */
function LastSyncLine({ lastUsedAt, now }: { lastUsedAt?: string; now: Date }) {
  const { t, i18n } = useTranslation();
  if (!lastUsedAt) {
    return <p className="text-sm">{t('stepSync.card.lastSyncNever')}</p>;
  }
  const last = lastSyncText(lastUsedAt, now, i18n.language);
  const key = { today: 'lastSyncToday', yesterday: 'lastSyncYesterday', date: 'lastSyncDate' }[last.day];
  return <p className="text-sm">{t(`stepSync.card.${key}`, last)}</p>;
}
