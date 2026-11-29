import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ACTIVITY_LEVELS, type ActivityLevel, type BodyData, type Sex } from '../../api/types';
import { ChoiceList, FieldMessage, NumberField } from '../../ui/fields';
import { parseDecimal, toInputText } from '../../ui/numbers';
import { useSave } from '../useSave';
import { StepForm } from './StepForm';
import type { StepProps } from './types';

/** Step 1, PRF-01. */
export function BodyStep({ initial, submitLabel, onSave, onStop }: StepProps<BodyData>) {
  const { t, i18n } = useTranslation();
  const birthDateId = useId();
  const [sex, setSex] = useState<Sex | undefined>(initial?.sex);
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? '');
  const [height, setHeight] = useState(toInputText(initial?.heightCm, i18n.language));
  const [weight, setWeight] = useState(toInputText(initial?.weightKg, i18n.language));
  const [activity, setActivity] = useState<ActivityLevel | undefined>(initial?.activityLevel);
  const { save, saving, fields, general } = useSave(onSave, onStop);

  function submit() {
    void save({
      sex,
      birthDate: birthDate || undefined,
      heightCm: parseDecimal(height),
      weightKg: parseDecimal(weight),
      activityLevel: activity,
    } as BodyData);
  }

  return (
    <StepForm submitLabel={submitLabel} saving={saving} general={general} onSubmit={submit}>
      <ChoiceList
        legend={t('onboarding.body.sex')}
        columns
        value={sex}
        onChange={setSex}
        error={fields.sex}
        choices={(['MALE', 'FEMALE'] as const).map((value) => ({ value, label: t(`onboarding.body.${value}`) }))}
      />
      <div className="flex flex-col gap-2 rounded-card bg-surface px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={birthDateId} className="text-[15px] font-semibold">
            {t('onboarding.body.birthDate')}
          </label>
          <input
            id={birthDateId}
            type="date"
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            aria-invalid={fields.birthDate ? true : undefined}
            className="h-13 rounded-control bg-surface-2 px-3.5 font-semibold text-ink"
          />
        </div>
        <FieldMessage id={`${birthDateId}-message`} message={fields.birthDate} />
      </div>
      <NumberField label={t('onboarding.body.height')} unit={t('common.cm')} value={height} onChange={setHeight} error={fields.heightCm} />
      <NumberField label={t('onboarding.body.weight')} unit={t('common.kg')} value={weight} onChange={setWeight} error={fields.weightKg} />
      <ChoiceList
        legend={t('onboarding.body.activity')}
        value={activity}
        onChange={setActivity}
        error={fields.activityLevel}
        choices={ACTIVITY_LEVELS.map((value) => ({
          value,
          label: t(`onboarding.body.${value}`),
          hint: t(`onboarding.body.${value}_hint`),
        }))}
      />
    </StepForm>
  );
}
