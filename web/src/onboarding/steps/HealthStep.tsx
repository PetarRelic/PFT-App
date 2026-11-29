import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HEALTH_CONDITIONS, type HealthChoice, type HealthCondition } from '../../api/types';
import { DisclaimerText } from '../../disclaimer/Disclaimer';
import { useSave } from '../useSave';
import { StepForm } from './StepForm';
import type { StepProps } from './types';

interface HealthStepProps extends StepProps<HealthChoice> {
  disclaimerVersion: number;
}

/** Step 5, PRF-06: health conditions, then the disclaimer, which must be accepted (PRF-06b). */
export function HealthStep({ initial, submitLabel, onSave, onStop, disclaimerVersion }: HealthStepProps) {
  const { t } = useTranslation();
  const acceptId = useId();
  const [conditions, setConditions] = useState<HealthCondition[]>(initial?.conditions ?? []);
  const [accepted, setAccepted] = useState(initial?.acceptedDisclaimerVersion === disclaimerVersion);
  const { save, saving, general } = useSave(onSave, onStop);

  function toggle(condition: HealthCondition) {
    setConditions(conditions.includes(condition) ? conditions.filter((item) => item !== condition) : [...conditions, condition]);
  }

  return (
    <StepForm
      submitLabel={submitLabel}
      saving={saving}
      general={general}
      canSubmit={accepted}
      onSubmit={() => void save({ conditions, acceptedDisclaimerVersion: disclaimerVersion })}
    >
      <fieldset className="flex flex-col gap-2.5">
        <legend className="pb-2.5 text-[15px] font-semibold">{t('onboarding.health.conditionsLabel')}</legend>
        {HEALTH_CONDITIONS.map((condition) => (
          <label key={condition} className="flex min-h-14 cursor-pointer items-center gap-3.5 rounded-[18px] bg-surface px-4 py-3 has-checked:bg-tint">
            <input type="checkbox" checked={conditions.includes(condition)} onChange={() => toggle(condition)} className="size-5 accent-accent" />
            <span className="text-base font-semibold">{t(`onboarding.health.${condition}`)}</span>
          </label>
        ))}
      </fieldset>
      <DisclaimerText />
      <label htmlFor={acceptId} className="flex min-h-14 cursor-pointer items-center gap-3.5 rounded-[18px] border-2 border-accent bg-surface px-4 py-3">
        <input id={acceptId} type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="size-5 accent-accent" />
        <span className="text-base font-semibold">{t('onboarding.health.accept')}</span>
      </label>
    </StepForm>
  );
}
