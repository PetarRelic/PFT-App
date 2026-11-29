import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EQUIPMENT, EXPERIENCES, type Equipment, type Experience, type TrainingChoice } from '../../api/types';
import { CheckboxList, ChoiceList, NumberField } from '../../ui/fields';
import { parseDecimal } from '../../ui/numbers';
import { useSave } from '../useSave';
import { StepForm } from './StepForm';
import type { StepProps } from './types';

const DAY_CHOICES = ['2', '3', '4', '5', '6'] as const;
const QUICK_SESSIONS = [45, 60, 75, 90];

/** Step 3, PRF-03. */
export function TrainingStep({ initial, submitLabel, onSave, onStop }: StepProps<TrainingChoice>) {
  const { t } = useTranslation();
  const [days, setDays] = useState<string | undefined>(initial ? String(initial.daysPerWeek) : undefined);
  const [session, setSession] = useState(initial ? String(initial.sessionMinutes) : '60');
  const [experience, setExperience] = useState<Experience | undefined>(initial?.experience);
  const [equipment, setEquipment] = useState<Equipment[]>(initial?.equipment ?? [...EQUIPMENT]);
  const { save, saving, fields, general } = useSave(onSave, onStop);

  function submit() {
    void save({
      daysPerWeek: days === undefined ? undefined : Number(days),
      sessionMinutes: parseDecimal(session),
      experience,
      equipment,
    } as TrainingChoice);
  }

  return (
    <StepForm submitLabel={submitLabel} saving={saving} general={general} onSubmit={submit}>
      <ChoiceList
        legend={t('onboarding.training.days')}
        columns
        value={days as (typeof DAY_CHOICES)[number] | undefined}
        onChange={setDays}
        error={fields.daysPerWeek}
        choices={DAY_CHOICES.map((value) => ({ value, label: value }))}
      />
      <div className="flex flex-col gap-2">
        <NumberField
          label={t('onboarding.training.session')}
          unit={t('common.min')}
          decimal={false}
          value={session}
          onChange={setSession}
          error={fields.sessionMinutes}
        />
        <div className="flex flex-wrap gap-2">
          {QUICK_SESSIONS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              aria-pressed={session === String(minutes)}
              onClick={() => setSession(String(minutes))}
              className="min-h-11 rounded-pill border-2 border-line bg-surface px-4 text-sm font-semibold aria-pressed:border-accent aria-pressed:bg-tint"
            >
              {minutes} {t('common.min')}
            </button>
          ))}
        </div>
      </div>
      <ChoiceList
        legend={t('onboarding.training.experience')}
        value={experience}
        onChange={setExperience}
        error={fields.experience}
        choices={EXPERIENCES.map((value) => ({
          value,
          label: t(`onboarding.training.${value}`),
          hint: t(`onboarding.training.${value}_hint`),
        }))}
      />
      <CheckboxList
        legend={t('onboarding.training.equipment')}
        values={equipment}
        onChange={setEquipment}
        choices={EQUIPMENT.map((value) => ({ value, label: t(`onboarding.training.${value}`) }))}
      />
    </StepForm>
  );
}
