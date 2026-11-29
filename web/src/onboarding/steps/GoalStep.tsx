import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PACES, type GoalChoice, type Pace, type Targets } from '../../api/types';
import { ChoiceList, NumberField } from '../../ui/fields';
import { formatDate, formatNumber, parseDecimal, toInputText } from '../../ui/numbers';
import { useSave } from '../useSave';
import { StepForm } from './StepForm';
import type { StepProps } from './types';

const PREVIEW_DELAY_MS = 300;

interface GoalStepProps extends StepProps<GoalChoice> {
  currentWeightKg?: number;
  preview: (goal: GoalChoice) => Promise<Targets>;
}

/** Step 2, PRF-02: the target and goal date update while the user chooses (PRF-02a). */
export function GoalStep({ initial, submitLabel, onSave, onStop, currentWeightKg, preview }: GoalStepProps) {
  const { t, i18n } = useTranslation();
  const [goal, setGoal] = useState(toInputText(initial?.goalWeightKg, i18n.language));
  const [pace, setPace] = useState<Pace>(initial?.pace ?? 'HALF_PERCENT');
  const [targets, setTargets] = useState<Targets>();
  const { save, saving, fields, general } = useSave(onSave, onStop);
  const goalKg = parseDecimal(goal);

  useEffect(() => {
    if (goalKg === undefined) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      preview({ goalWeightKg: goalKg, pace })
        .then((result) => active && setTargets(result))
        .catch(() => active && setTargets(undefined));
    }, PREVIEW_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [goalKg, pace, preview]);

  const shownTargets = goalKg === undefined ? undefined : targets;
  const language = i18n.language;

  return (
    <StepForm submitLabel={submitLabel} saving={saving} general={general} onSubmit={() => void save({ goalWeightKg: goalKg, pace } as GoalChoice)}>
      <NumberField
        label={t('onboarding.goal.goalWeight')}
        hint={currentWeightKg === undefined ? undefined : t('onboarding.goal.now', { weight: formatNumber(currentWeightKg, language) })}
        unit={t('common.kg')}
        value={goal}
        onChange={setGoal}
        error={fields.goalWeightKg}
      />
      <ChoiceList
        legend={t('onboarding.goal.pace')}
        value={pace}
        onChange={setPace}
        choices={PACES.map((value) => ({
          value,
          label: t(`onboarding.goal.${value}`),
          hint: t(`onboarding.goal.${value}_hint`),
        }))}
      />
      <section
        aria-label={t('onboarding.goal.dailyTarget')}
        aria-live="polite"
        className="flex items-center justify-between rounded-[22px] bg-ink px-5 py-4.5 text-bg"
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold tracking-wider uppercase opacity-75">{t('onboarding.goal.dailyTarget')}</span>
          <span className="font-display text-[28px] font-bold">
            {shownTargets ? `${formatNumber(shownTargets.targetKcal, language)} ${t('common.kcal')}` : '–'}
          </span>
          {shownTargets && (
            <span className="text-sm opacity-75">
              {t('onboarding.goal.perWeek', { kg: formatNumber(shownTargets.expectedWeeklyLossKg, language, 2) })}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-0.5 text-right">
          <span className="text-xs font-semibold tracking-wider uppercase opacity-75">{t('onboarding.goal.goalReached')}</span>
          <span className="font-display text-xl font-bold">
            {shownTargets?.goalDate ? formatDate(shownTargets.goalDate, language) : t('onboarding.goal.noDate')}
          </span>
        </div>
      </section>
    </StepForm>
  );
}
