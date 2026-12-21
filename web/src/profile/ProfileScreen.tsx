import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { GoalChoice, OnboardingStep, ProfileAnswers, Targets } from '../api/types';
import { DinnerTimeSetting } from '../dinner/DinnerTimeSetting';
import { DisclaimerText } from '../disclaimer/Disclaimer';
import { BodyStep } from '../onboarding/steps/BodyStep';
import { FoodStep } from '../onboarding/steps/FoodStep';
import { GoalStep } from '../onboarding/steps/GoalStep';
import { HealthStep } from '../onboarding/steps/HealthStep';
import { TrainingStep } from '../onboarding/steps/TrainingStep';
import { InstallApp } from '../pwa/PwaControls';
import { StepSyncCard } from '../stepsync/StepSyncCard';
import { TargetsCard } from '../today/TargetsCard';
import { Button } from '../ui/Button';
import { formatNumber } from '../ui/numbers';
import { DeleteAccount } from './DeleteAccount';
import { WorkoutSettings } from '../workout/restTimer/WorkoutSettings';
import { FollowPlanSwitch } from './FollowPlanSwitch';
import { YourData } from './YourData';

type EditableStep = Exclude<OnboardingStep, 'SUMMARY'>;
const SECTIONS: EditableStep[] = ['BODY', 'GOAL', 'TRAINING', 'FOOD', 'HEALTH'];

interface ProfileScreenProps {
  api: PftApi;
  email: string;
  disclaimerVersion: number;
  onLogOut: () => void;
  onDeleted: () => void;
}

/**
 * PRF-05: every answer can be changed; a save works the targets out again (PRF-05b). Also step sync (UI-11),
 * download my data (PRIV-01), log out and delete.
 * HOME-01h: the targets card leads the screen.
 */
export function ProfileScreen({ api, email, disclaimerVersion, onLogOut, onDeleted }: ProfileScreenProps) {
  const { t, i18n } = useTranslation();
  const [answers, setAnswers] = useState<ProfileAnswers>();
  const [editing, setEditing] = useState<EditableStep>();
  const [savedKcal, setSavedKcal] = useState<number>();
  const [targets, setTargets] = useState<Targets>();
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  useEffect(() => {
    let active = true;
    void api.getProfile().then((loaded) => active && setAnswers(loaded));
    void api
      .getTargets()
      .then((loaded) => active && setTargets(loaded))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api]);

  const preview = useCallback((goal: GoalChoice) => api.previewTargets(goal), [api]);
  const loadWeek = useCallback(() => api.getWeekPlan(), [api]);

  async function saved(save: Promise<ProfileAnswers>) {
    setAnswers(await save);
    setEditing(undefined);
    const updated = await api.getTargets();
    setTargets(updated);
    setSavedKcal(updated.targetKcal);
  }

  async function deleteAccount(typedEmail: string) {
    await api.deleteAccount(typedEmail);
    onDeleted();
  }

  const title = (
    <h1 id="profile-title" className="font-display text-3xl font-bold tracking-tight">
      {t('profile.title')}
    </h1>
  );
  if (!answers) {
    return (
      <section className="flex flex-col gap-5" aria-labelledby="profile-title">
        {title}
        <p className="text-muted">{t('common.loading')}</p>
      </section>
    );
  }

  const save = t('common.save');
  return (
    <section className="flex flex-col gap-5" aria-labelledby="profile-title">
      {title}
      <p className="text-sm text-muted">{email}</p>
      {targets && (
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-bold">{t('profile.targets')}</h2>
          <TargetsCard targets={targets} trainingDays={answers.training?.daysPerWeek} />
        </div>
      )}
      <InstallApp />
      {savedKcal !== undefined && (
        <p role="status" className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">
          {t('profile.saved', { kcal: formatNumber(savedKcal, i18n.language) })}
        </p>
      )}
      {SECTIONS.map((section) => (
        <div key={section} className="flex flex-col gap-3 rounded-card bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">{t(`profile.sections.${section}`)}</h2>
            <Button variant="secondary" className="min-h-11 px-4 text-sm" onClick={() => setEditing(editing === section ? undefined : section)}>
              {editing === section ? t('common.cancel') : t('common.edit')}
            </Button>
          </div>
          {editing === section && section === 'BODY' && (
            <BodyStep initial={answers.body} submitLabel={save} onSave={(value) => saved(api.saveBody(value))} />
          )}
          {editing === section && section === 'GOAL' && (
            <GoalStep
              initial={answers.goal}
              currentWeightKg={answers.body?.weightKg}
              preview={preview}
              submitLabel={save}
              onSave={(value) => saved(api.saveGoal(value))}
            />
          )}
          {section === 'TRAINING' && <FollowPlanSwitch loadWeek={loadWeek} setFollowPlan={api.setFollowPlan} />}
          {section === 'TRAINING' && <WorkoutSettings />}
          {editing === section && section === 'TRAINING' && (
            <TrainingStep initial={answers.training} submitLabel={save} onSave={(value) => saved(api.saveTraining(value))} />
          )}
          {section === 'FOOD' && <DinnerTimeSetting />}
          {editing === section && section === 'FOOD' && (
            <FoodStep initial={answers.food} submitLabel={save} foods={api} onSave={(value) => saved(api.saveFood(value))} />
          )}
          {editing === section && section === 'HEALTH' && (
            <HealthStep
              initial={answers.health}
              disclaimerVersion={disclaimerVersion}
              submitLabel={save}
              onSave={(value) => saved(api.saveHealth(value))}
            />
          )}
        </div>
      ))}
      <Button variant="secondary" onClick={() => setShowDisclaimer(!showDisclaimer)}>
        {t('profile.readDisclaimer')}
      </Button>
      {showDisclaimer && <DisclaimerText />}
      <Button variant="secondary" onClick={onLogOut}>
        {t('profile.logOut')}
      </Button>
      <StepSyncCard api={api} />
      <YourData exportMyData={api.exportMyData} />
      <DeleteAccount email={email} onDelete={deleteAccount} />
    </section>
  );
}
