import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import type { StopReason } from './fieldErrors';

interface StopScreenProps {
  reason: StopReason;
  onChangeAnswers: () => void;
  onLogOut: () => void;
}

/** PRF-01c, PRF-01d, PRF-06a: no plan is offered; the user can change answers or log out. */
export function StopScreen({ reason, onChangeAnswers, onLogOut }: StopScreenProps) {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-6" aria-labelledby="stop-title">
      <h1 id="stop-title" className="font-display text-3xl leading-tight font-bold">
        {t('onboarding.stop.title')}
      </h1>
      <p className="text-base">{t(`onboarding.stop.${reason}`)}</p>
      <Button variant="secondary" onClick={onChangeAnswers}>
        {t('onboarding.stop.change')}
      </Button>
      <Button variant="secondary" onClick={onLogOut}>
        {t('profile.logOut')}
      </Button>
    </section>
  );
}
