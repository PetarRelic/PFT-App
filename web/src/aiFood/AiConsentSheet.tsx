import { useTranslation } from 'react-i18next';
import { Sheet } from '../meals/Sheet';
import { Button } from '../ui/Button';

interface AiConsentSheetProps {
  onAllow: () => void;
  onNotNow: () => void;
  onClose: () => void;
}

/** ORG-3c: what is sent to the AI, to whom and what never is, before the first meal is described. */
export function AiConsentSheet({ onAllow, onNotNow, onClose }: AiConsentSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet title={t('aiFood.allow.title')} onClose={onClose}>
      <p className="text-[15px]">{t('aiFood.allow.sent')}</p>
      <p className="text-[15px]">{t('aiFood.allow.never')}</p>
      <a href="/privacy" target="_blank" rel="noreferrer" className="flex min-h-12 items-center self-start text-sm font-semibold text-link underline">
        {t('aiFood.allow.privacy')}
      </a>
      <Button onClick={onAllow}>{t('aiFood.allow.yes')}</Button>
      <Button variant="secondary" onClick={onNotNow}>
        {t('aiFood.allow.notNow')}
      </Button>
    </Sheet>
  );
}
