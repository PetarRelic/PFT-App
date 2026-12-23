import { useTranslation } from 'react-i18next';
import { EQUIPMENT, EXPERIENCES, type Equipment, type Experience } from '../../api/types';
import { CheckboxList, ChoiceList, NumberField } from '../../ui/fields';

const QUICK_SESSIONS = [45, 60, 75, 90];

/** PRF-03: minutes typed in, or one of the usual lengths. */
export function SessionLengthField({ value, onChange, error }: { value: string; onChange: (minutes: string) => void; error?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <NumberField label={t('onboarding.training.session')} unit={t('common.min')} decimal={false} value={value} onChange={onChange} error={error} />
      <div className="flex flex-wrap gap-2">
        {QUICK_SESSIONS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            aria-pressed={value === String(minutes)}
            onClick={() => onChange(String(minutes))}
            className="min-h-12 rounded-pill border-2 border-line bg-surface px-4 text-sm font-semibold aria-pressed:border-accent aria-pressed:bg-tint"
          >
            {minutes} {t('common.min')}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ExperienceFieldProps {
  value: Experience | undefined;
  onChange: (experience: Experience) => void;
  error?: string;
  /** For a row that already says the same. */
  hideLegend?: boolean;
}

export function ExperienceField({ value, onChange, error, hideLegend }: ExperienceFieldProps) {
  const { t } = useTranslation();
  return (
    <ChoiceList
      legend={t('onboarding.training.experience')}
      hideLegend={hideLegend}
      value={value}
      onChange={onChange}
      error={error}
      choices={EXPERIENCES.map((experience) => ({
        value: experience,
        label: t(`onboarding.training.${experience}`),
        hint: t(`onboarding.training.${experience}_hint`),
      }))}
    />
  );
}

export function EquipmentField({ values, onChange }: { values: Equipment[]; onChange: (equipment: Equipment[]) => void }) {
  const { t } = useTranslation();
  return (
    <CheckboxList
      legend={t('onboarding.training.equipment')}
      values={values}
      onChange={onChange}
      choices={EQUIPMENT.map((value) => ({ value, label: t(`onboarding.training.${value}`) }))}
    />
  );
}
