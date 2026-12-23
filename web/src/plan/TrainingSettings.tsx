import { useCallback, useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { TrainingRequest } from '../api/types';
import { FollowPlanSwitch } from '../profile/FollowPlanSwitch';
import { SavedNote } from '../profile/SavedNote';
import { LoadedCard } from '../today/LoadedCard';
import { useLoaded } from '../today/useLoaded';
import { SubPage } from '../ui/SubPage';
import { WorkoutSettings } from '../workout/restTimer/WorkoutSettings';
import { TrainingDaysForm } from './TrainingDaysForm';

export type TrainingSettingsApi = Pick<PftApi, 'getProfile' | 'getWeekPlan' | 'saveTraining' | 'getTargets' | 'setFollowPlan'>;

/** ORG-8b: everything about training that can be set, on one page. */
export function TrainingSettings({ api, onBack }: { api: TrainingSettingsApi; onBack: () => void }) {
  const { t } = useTranslation();
  const [savedKcal, setSavedKcal] = useState<number>();
  const loadWeek = useCallback(() => api.getWeekPlan(), [api]);
  const { state, retry } = useLoaded(async () => {
    const [profile, week] = await Promise.all([api.getProfile(), api.getWeekPlan()]);
    return { training: profile.training, trainingDays: week.trainingDays };
  }, [api]);

  async function save(request: TrainingRequest) {
    setSavedKcal(undefined);
    await api.saveTraining(request);
    setSavedKcal((await api.getTargets()).targetKcal);
  }

  return (
    <SubPage title={t('gym.settings.title')} onBack={onBack}>
      {savedKcal !== undefined && <SavedNote kcal={savedKcal} />}
      <LoadedCard loaded={state} onRetry={retry} skeletonClass="h-96">
        {({ training, trainingDays }) => training && <TrainingDaysForm training={training} trainingDays={trainingDays} onSave={save} />}
      </LoadedCard>
      <Card title={t('gym.settings.workout')}>
        <WorkoutSettings />
      </Card>
      <Card title={t('gym.settings.plan')}>
        <FollowPlanSwitch loadWeek={loadWeek} setFollowPlan={api.setFollowPlan} />
      </Card>
    </SubPage>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1 rounded-card bg-surface px-5 py-4">
      <h2 id={id} className="font-display text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}
