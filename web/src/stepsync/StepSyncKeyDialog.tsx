import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Sheet } from '../meals/Sheet';
import { Button } from '../ui/Button';
import { CopyButton } from './CopyButton';
import { GUIDE_PATH } from './stepSyncText';

interface StepSyncKeyDialogProps {
  stepSyncKey: string;
  copy: (text: string) => Promise<void>;
  onClose: () => void;
}

/**
 * SYNC-01, UI-12: the new key, shown once, with Copy and the way to the setup guide. Rendered at the end of the page,
 * so the Profile cards below cannot cover it.
 */
export function StepSyncKeyDialog({ stepSyncKey, copy, onClose }: StepSyncKeyDialogProps) {
  const { t } = useTranslation();
  return createPortal(
    <Sheet title={t('stepSync.dialog.title')} onClose={onClose}>
      <p className="text-sm">{t('stepSync.dialog.body')}</p>
      <code className="block rounded-control bg-surface-2 p-4 font-mono text-sm break-all select-all">{stepSyncKey}</code>
      <CopyButton text={stepSyncKey} label={t('stepSync.dialog.copy')} copy={copy} />
      <a href={GUIDE_PATH} className="self-start text-sm font-semibold text-link underline">
        {t('stepSync.dialog.openGuide')}
      </a>
      <Button onClick={onClose}>{t('stepSync.dialog.done')}</Button>
    </Sheet>,
    document.body,
  );
}
