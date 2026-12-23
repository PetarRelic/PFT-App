import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { PlanDay, WeekPlan, Workout } from '../api/gymTypes';
import { addDays, shortDate, weekEnd } from '../progress/progressText';
import { BackIcon, NextIcon, SettingsIcon } from '../shell/icons';
import { RoundButton } from '../shell/RoundButton';
import { TabHeader } from '../shell/TabHeader';
import { LoadedCard } from '../today/LoadedCard';
import { workoutToDo } from '../today/todayView';
import { useLoaded } from '../today/useLoaded';
import { WorkoutCard } from '../today/WorkoutCard';
import { Button } from '../ui/Button';
import { PlanDayRow } from './PlanDayRow';
import { TrainingSettings, type TrainingSettingsApi } from './TrainingSettings';

interface PlanScreenProps {
  api: TrainingSettingsApi & Pick<PftApi, 'getToday'>;
  /** Today in Belgrade (GYM-02e). */
  today: string;
  onStart: (day: PlanDay, deload: boolean) => void;
  onEdit: (workout: Workout, day: PlanDay) => void;
}

/** ORG-8: the Training tab, with its settings as a page of their own. */
export function PlanScreen({ api, today, onStart, onEdit }: PlanScreenProps) {
  const { t } = useTranslation();
  const [inSettings, setInSettings] = useState(false);
  if (inSettings) {
    return <TrainingSettings api={api} onBack={() => setInSettings(false)} />;
  }
  const openSettings = () => setInSettings(true);
  return (
    <section aria-labelledby="training-title" className="flex flex-col gap-4">
      <TabHeader id="training-title" title={t('nav.training')}>
        <RoundButton label={t('gym.settings.title')} onClick={openSettings}>
          <SettingsIcon />
        </RoundButton>
      </TabHeader>
      <Week api={api} today={today} onStart={onStart} onEdit={onEdit} onChangeDays={openSettings} />
    </section>
  );
}

/** ORG-8a: today's workout while it is still to do, then Monday to Sunday. */
function Week({ api, today, onStart, onEdit, onChangeDays }: PlanScreenProps & { onChangeDays: () => void }) {
  const [date, setDate] = useState<string>();
  const { state, retry } = useLoaded(() => api.getWeekPlan(date), [api, date]);
  const { state: todaysPlan } = useLoaded(() => api.getToday(), [api]);

  return (
    <LoadedCard loaded={state} onRetry={retry} skeletonClass="h-96">
      {(plan) => (
        <>
          <WeekPicker plan={plan} onChange={setDate} />
          {plan.days.some((day) => day.date === today) && todaysPlan.status === 'ready' && workoutToDo(todaysPlan.value) && (
            <WorkoutCard today={todaysPlan.value} onStart={(day) => onStart(day, todaysPlan.value.deload)} onEdit={onEdit} />
          )}
          <WeekNotes plan={plan} />
          <DayList plan={plan} today={today} onStart={onStart} onEdit={onEdit} />
          {plan.followPlan && <ChangeDays onClick={onChangeDays} />}
        </>
      )}
    </LoadedCard>
  );
}

function weekLabelValues(plan: WeekPlan, language: string) {
  return { number: plan.weekNumber, from: shortDate(plan.weekStart, language), to: shortDate(weekEnd(plan.weekStart), language) };
}

function WeekPicker({ plan, onChange }: { plan: WeekPlan; onChange: (date: string) => void }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-2">
      <RoundButton label={t('gym.plan.previous')} onClick={() => onChange(addDays(plan.weekStart, -7))}>
        <BackIcon />
      </RoundButton>
      <h2 className="text-center text-[15px] font-semibold">{t('gym.plan.week', weekLabelValues(plan, i18n.language))}</h2>
      <RoundButton label={t('gym.plan.next')} onClick={() => onChange(addDays(plan.weekStart, 7))}>
        <NextIcon size={18} />
      </RoundButton>
    </div>
  );
}

/** GYM-02d, GYM-01h: the deload week, and muscle groups with too little or too much work. */
function WeekNotes({ plan }: { plan: WeekPlan }) {
  const { t } = useTranslation();
  if (!plan.followPlan) {
    return null;
  }
  return (
    <>
      {plan.deload && <p className="rounded-control bg-tint px-4 py-3 text-sm font-semibold">{t('gym.today.deload')}</p>}
      {plan.volumeFlags.length > 0 && (
        <p className="rounded-control bg-surface-2 px-4 py-3 text-sm">{t('gym.plan.volume', { groups: plan.volumeFlags.map((group) => t(`gym.muscle.${group}`)).join(', ') })}</p>
      )}
    </>
  );
}

function DayList({ plan, today, onStart, onEdit }: Pick<PlanScreenProps, 'today' | 'onStart' | 'onEdit'> & { plan: WeekPlan }) {
  const { t, i18n } = useTranslation();
  return (
    <ul aria-label={t('gym.plan.week', weekLabelValues(plan, i18n.language))} className="flex flex-col divide-y divide-line rounded-card bg-surface px-5 py-1">
      {plan.days.map((day) => (
        <PlanDayRow key={day.date} day={day} followPlan={plan.followPlan} today={today} onStart={() => onStart(day, plan.deload)} onEdit={(workout) => onEdit(workout, day)} />
      ))}
    </ul>
  );
}

function ChangeDays({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Button variant="secondary" onClick={onClick} className="self-start">
      {t('gym.plan.changeDays')}
    </Button>
  );
}
