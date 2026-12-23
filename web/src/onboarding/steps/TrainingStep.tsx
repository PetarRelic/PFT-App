import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EQUIPMENT, type Equipment, type Experience, type TrainingChoice } from '../../api/types';
import { ChoiceList } from '../../ui/fields';
import { parseDecimal } from '../../ui/numbers';
import { useSave } from '../useSave';
import { StepForm } from './StepForm';
import { EquipmentField, ExperienceField, SessionLengthField } from './trainingFields';
import type { StepProps } from './types';

const DAY_CHOICES = ['2', '3', '4', '5', '6'] as const;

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
      <SessionLengthField value={session} onChange={setSession} error={fields.sessionMinutes} />
      <ExperienceField value={experience} onChange={setExperience} error={fields.experience} />
      <EquipmentField values={equipment} onChange={setEquipment} />
    </StepForm>
  );
}
