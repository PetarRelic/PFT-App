import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import { QUESTIONNAIRE_STEPS, type GoalChoice, type OnboardingStep, type ProfileAnswers } from '../api/types';
import type { StopReason } from './fieldErrors';
import { StopScreen } from './StopScreen';
import { BodyStep } from './steps/BodyStep';
import { FoodStep } from './steps/FoodStep';
import { GoalStep } from './steps/GoalStep';
import { HealthStep } from './steps/HealthStep';
import { SummaryStep } from './steps/SummaryStep';
import { TrainingStep } from './steps/TrainingStep';

const STEP_KEYS: Record<OnboardingStep, string> = {
  BODY: 'body',
  GOAL: 'goal',
  TRAINING: 'training',
  FOOD: 'food',
  HEALTH: 'health',
  SUMMARY: 'summary',
};

interface QuestionnaireProps {
  api: PftApi;
  disclaimerVersion: number;
  onComplete: () => void;
  onLogOut: () => void;
}

/** PRF-00: six steps in order, answers saved on the server at each Next (PRF-00c), Back keeps them (PRF-00d). */
export function Questionnaire({ api, disclaimerVersion, onComplete, onLogOut }: QuestionnaireProps) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<ProfileAnswers>();
  const [step, setStep] = useState<OnboardingStep>('BODY');
  const [stop, setStop] = useState<StopReason>();

  useEffect(() => {
    let active = true;
    void api.getProfile().then((loaded) => {
      if (active) {
        setAnswers(loaded);
        setStep(loaded.onboarding.nextStep);
      }
    });
    return () => {
      active = false;
    };
  }, [api]);

  const preview = useCallback((goal: GoalChoice) => api.previewTargets(goal), [api]);
  const loadTargets = useCallback(() => api.getTargets(), [api]);

  if (!answers) {
    return <p className="text-muted">{t('common.loading')}</p>;
  }
  if (stop) {
    return <StopScreen reason={stop} onChangeAnswers={() => setStop(undefined)} onLogOut={onLogOut} />;
  }

  const index = QUESTIONNAIRE_STEPS.indexOf(step);
  const goTo = (offset: number) => setStep(QUESTIONNAIRE_STEPS[index + offset] ?? step);
  const saved = async (save: Promise<ProfileAnswers>) => {
    setAnswers(await save);
    goTo(1);
  };
  const next = t('common.next');

  return (
    <section className="flex flex-col gap-5" aria-labelledby="step-title">
      <div className="flex items-center gap-3">
        {index > 0 && (
          <button
            type="button"
            aria-label={t('common.back')}
            onClick={() => goTo(-1)}
            className="flex size-11 items-center justify-center rounded-full border border-line bg-surface"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}
        <div
          role="progressbar"
          aria-label={t('onboarding.stepOf', { step: index + 1, total: QUESTIONNAIRE_STEPS.length })}
          aria-valuemin={1}
          aria-valuemax={QUESTIONNAIRE_STEPS.length}
          aria-valuenow={index + 1}
          className="grid flex-1 grid-cols-6 gap-1.5"
        >
          {QUESTIONNAIRE_STEPS.map((item, position) => (
            <span key={item} className={`h-1.5 rounded-full ${position <= index ? 'bg-accent' : 'bg-line'}`} />
          ))}
        </div>
        <span className="text-sm font-semibold text-muted">
          {index + 1} / {QUESTIONNAIRE_STEPS.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold tracking-wider text-link uppercase">{t(`onboarding.${STEP_KEYS[step]}.eyebrow`)}</span>
        <h1 id="step-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
          {t(`onboarding.${STEP_KEYS[step]}.title`)}
        </h1>
      </div>
      {step === 'BODY' && <BodyStep initial={answers.body} submitLabel={next} onStop={setStop} onSave={(value) => saved(api.saveBody(value))} />}
      {step === 'GOAL' && (
        <GoalStep
          initial={answers.goal}
          currentWeightKg={answers.body?.weightKg}
          preview={preview}
          submitLabel={next}
          onStop={setStop}
          onSave={(value) => saved(api.saveGoal(value))}
        />
      )}
      {step === 'TRAINING' && <TrainingStep initial={answers.training} submitLabel={next} onSave={(value) => saved(api.saveTraining(value))} />}
      {step === 'FOOD' && <FoodStep initial={answers.food} submitLabel={next} foods={api} onSave={(value) => saved(api.saveFood(value))} />}
      {step === 'HEALTH' && (
        <HealthStep
          initial={answers.health}
          disclaimerVersion={disclaimerVersion}
          submitLabel={next}
          onStop={setStop}
          onSave={(value) => saved(api.saveHealth(value))}
        />
      )}
      {step === 'SUMMARY' && (
        <SummaryStep
          loadTargets={loadTargets}
          trainingDays={answers.training?.daysPerWeek}
          onCreate={async () => {
            await api.completeOnboarding();
            onComplete();
          }}
        />
      )}
    </section>
  );
}
