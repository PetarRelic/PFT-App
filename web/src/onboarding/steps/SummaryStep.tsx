import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Targets } from '../../api/types';
import { TargetsCard } from '../../today/TargetsCard';
import { Button } from '../../ui/Button';

interface SummaryStepProps {
  loadTargets: () => Promise<Targets>;
  trainingDays?: number;
  onCreate: () => Promise<void>;
}

/** Step 6, PRF-00e and PRF-00f. */
export function SummaryStep({ loadTargets, trainingDays, onCreate }: SummaryStepProps) {
  const { t } = useTranslation();
  const [targets, setTargets] = useState<Targets>();
  const [failed, setFailed] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    loadTargets()
      .then((result) => active && setTargets(result))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [loadTargets]);

  async function create() {
    setCreating(true);
    try {
      await onCreate();
    } catch {
      setFailed(true);
      setCreating(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {targets ? <TargetsCard targets={targets} trainingDays={trainingDays} /> : <p className="text-muted">{t('common.loading')}</p>}
      {failed && (
        <p role="alert" className="text-sm font-medium text-link">
          {t('common.unknownError')}
        </p>
      )}
      <Button className="w-full" disabled={!targets || creating} onClick={() => void create()}>
        {t('onboarding.summary.create')}
      </Button>
    </div>
  );
}
