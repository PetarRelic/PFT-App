import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { GoalChoice, ProfileAnswers } from '../api/types';
import { BodyStep } from '../onboarding/steps/BodyStep';
import { FoodStep } from '../onboarding/steps/FoodStep';
import { GoalStep } from '../onboarding/steps/GoalStep';
import { HealthStep } from '../onboarding/steps/HealthStep';
import { TrainingStep } from '../onboarding/steps/TrainingStep';
import { WorkoutSettings } from '../workout/restTimer/WorkoutSettings';
import { FollowPlanSwitch } from './FollowPlanSwitch';
import type { AnswersPage } from './profilePages';

interface AnswersFormProps {
  page: AnswersPage;
  api: PftApi;
  answers: ProfileAnswers;
  disclaimerVersion: number;
  onSave: (save: Promise<ProfileAnswers>) => Promise<void>;
}

/** PRF-05a, ORG-5b: the questionnaire's form for one part of my answers, with Save. */
export function AnswersForm({ page, api, answers, disclaimerVersion, onSave }: AnswersFormProps) {
  const { t } = useTranslation();
  const preview = useCallback((goal: GoalChoice) => api.previewTargets(goal), [api]);
  const loadWeek = useCallback(() => api.getWeekPlan(), [api]);
  const submitLabel = t('common.save');

  switch (page) {
    case 'BODY':
      return <BodyStep initial={answers.body} submitLabel={submitLabel} onSave={(value) => onSave(api.saveBody(value))} />;
    case 'GOAL':
      return (
        <GoalStep initial={answers.goal} currentWeightKg={answers.body?.weightKg} preview={preview} submitLabel={submitLabel} onSave={(value) => onSave(api.saveGoal(value))} />
      );
    case 'FOOD':
      return <FoodStep initial={answers.food} submitLabel={submitLabel} foods={api} onSave={(value) => onSave(api.saveFood(value))} />;
    case 'HEALTH':
      return <HealthStep initial={answers.health} disclaimerVersion={disclaimerVersion} submitLabel={submitLabel} onSave={(value) => onSave(api.saveHealth(value))} />;
    case 'TRAINING':
      return (
        <>
          <div className="flex flex-col gap-3 rounded-card bg-surface px-5 py-3">
            <FollowPlanSwitch loadWeek={loadWeek} setFollowPlan={api.setFollowPlan} />
            <WorkoutSettings />
          </div>
          <TrainingStep initial={answers.training} submitLabel={submitLabel} onSave={(value) => onSave(api.saveTraining(value))} />
        </>
      );
  }
}
