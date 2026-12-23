import type { TFunction } from 'i18next';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { Progress } from '../api/progressTypes';
import { Sheet } from '../meals/Sheet';
import { WaysToLogFood } from '../meals/WaysToLogFood';
import { todaysLog } from '../progress/dayLogEntry';
import { sleepWeightText } from '../progress/sleepWeightText';
import { MoonIcon, NextIcon, PlanIcon, StepsIcon, WaistIcon } from '../shell/icons';
import { formatNumber } from '../ui/numbers';
import { SHORT_FORM_NAMES, type LogStep, type ShortForm } from './logSteps';

interface LogMenuProps {
  /** Missing while it loads; the rows can be used already. */
  progress?: Progress;
  canDescribeMeals: boolean;
  offline: boolean;
  onPick: (step: LogStep) => void;
  onOwnWorkout: () => void;
  onClose: () => void;
}

const SHORT_FORMS: { form: ShortForm; Icon: ComponentType }[] = [
  { form: 'sleepWeight', Icon: MoonIcon },
  { form: 'waist', Icon: WaistIcon },
  { form: 'steps', Icon: StepsIcon },
];

/** ORG-7c: everything I can log, with today's value on each row. */
export function LogMenu({ progress, canDescribeMeals, offline, onPick, onOwnWorkout, onClose }: LogMenuProps) {
  const { t, i18n } = useTranslation();
  const hintOf = (form: ShortForm) => (offline ? t('offline.needsConnection') : progress && valueHint(form, progress, t, i18n.language));
  return (
    <Sheet title={t('log.title')} onClose={onClose}>
      <section aria-label={t('log.food')} className="flex flex-col gap-2.5">
        <h3 className="text-sm font-semibold">{t('log.food')}</h3>
        <WaysToLogFood disabled={offline} onDescribe={canDescribeMeals ? () => onPick('describe') : undefined} onScan={() => onPick('scan')} onSearch={() => onPick('search')} />
        {offline && <p className="text-sm text-muted">{t('offline.needsConnection')}</p>}
      </section>
      <ul className="flex flex-col divide-y divide-line">
        {SHORT_FORMS.map(({ form, Icon }) => (
          <li key={form}>
            <LogRow Icon={Icon} name={t(SHORT_FORM_NAMES[form])} hint={hintOf(form)} disabled={offline} onClick={() => onPick(form)} />
          </li>
        ))}
        <li>
          <LogRow Icon={PlanIcon} name={t('log.ownWorkout')} hint={t('log.ownWorkoutHint')} onClick={onOwnWorkout} />
        </li>
      </ul>
    </Sheet>
  );
}

function valueHint(form: ShortForm, progress: Progress, t: TFunction, language: string): string {
  const day = todaysLog(progress);
  const values: Record<ShortForm, string | undefined> = {
    sleepWeight: sleepWeightText(day, t, language),
    waist: day?.waistCm === undefined ? undefined : `${formatNumber(day.waistCm, language)} ${t('common.cm')}`,
    steps: day?.steps === undefined ? undefined : formatNumber(day.steps, language),
  };
  const value = values[form];
  if (value !== undefined) {
    return t('log.today', { value });
  }
  return form === 'waist' && progress.waistDue ? t('log.waistMissing') : t('log.notToday');
}

interface LogRowProps {
  Icon: ComponentType;
  name: string;
  hint?: string;
  disabled?: boolean;
  onClick: () => void;
}

function LogRow({ Icon, name, hint, disabled = false, onClick }: LogRowProps) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex min-h-16 w-full items-center gap-3 py-2 text-left disabled:text-muted">
      <span className="flex size-12 flex-none items-center justify-center rounded-control bg-surface-2">
        <Icon />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold">{name}</span> <span className="min-h-5 text-[13px] text-muted">{hint}</span>
      </span>
      <span className="text-muted">
        <NextIcon />
      </span>
    </button>
  );
}
