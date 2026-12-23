import type { TFunction } from 'i18next';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { WeekSummary } from '../api/progressTypes';
import { formatNumber } from '../ui/numbers';
import { exerciseName } from '../workout/gymText';
import { addDays, shortDate, signedNumber, weekEnd } from './progressText';

interface WeekSummaryCardProps {
  firstWeek: string;
  lastFinishedWeek: string;
  loadWeek: (weekStart: string) => Promise<WeekSummary>;
  /** Changes when a day was saved, so the week is loaded again (SLP-02d). */
  version: number;
}

/** PROG-03: the summary of the last finished week, with earlier weeks one at a time. Key it by the last finished week. */
export function WeekSummaryCard({ firstWeek, lastFinishedWeek, loadWeek, version }: WeekSummaryCardProps) {
  const { t, i18n } = useTranslation();
  const [weekStart, setWeekStart] = useState(lastFinishedWeek);
  const [week, setWeek] = useState<WeekSummary>();

  useEffect(() => {
    let active = true;
    void loadWeek(weekStart)
      .then((result) => active && setWeek(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [loadWeek, weekStart, version]);

  const title = t('progress.week.title', { from: shortDate(weekStart, i18n.language), to: shortDate(weekEnd(weekStart), i18n.language) });
  const number = (value: number) => formatNumber(value, i18n.language);

  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label={t('progress.week.previous')} disabled={weekStart <= firstWeek} onClick={() => setWeekStart(addDays(weekStart, -7))} className="min-h-12 min-w-12 rounded-pill bg-surface-2 font-bold disabled:opacity-40">
          ‹
        </button>
        <h2 className="text-center text-[15px] font-semibold">{title}</h2>
        <button type="button" aria-label={t('progress.week.next')} disabled={weekStart >= lastFinishedWeek} onClick={() => setWeekStart(addDays(weekStart, 7))} className="min-h-12 min-w-12 rounded-pill bg-surface-2 font-bold disabled:opacity-40">
          ›
        </button>
      </div>
      {week && week.weekStart === weekStart && (
        <dl className="flex flex-col gap-2 text-sm">
          <Row label={t('progress.week.weight')}>
            {week.weightChangeKg === undefined ? t('progress.week.notEnough') : `${signedNumber(week.weightChangeKg, i18n.language)} ${t('common.kg')}`}
          </Row>
          {week.followPlan && <Row label={t('progress.week.sessions')}>{t('progress.week.sessionsValue', { done: week.sessionsDone, planned: week.sessionsPlanned })}</Row>}
          {(week.ownWorkouts > 0 || !week.followPlan) && <Row label={t('progress.week.ownWorkouts')}>{week.ownWorkouts}</Row>}
          <Row label={t('progress.week.withinTarget')}>
            {week.daysWithinTarget === undefined ? (
              <span className="font-normal text-muted">{t('progress.week.noFood')}</span>
            ) : (
              t('progress.week.withinTargetValue', { days: week.daysWithinTarget, logged: week.foodLoggedDays ?? 0 })
            )}
          </Row>
          <Row label={t('progress.week.steps')}>
            {week.stepsAverage === undefined ? t('progress.week.noSteps') : t('progress.week.stepsValue', { steps: number(week.stepsAverage), days: week.stepDays })}
          </Row>
          <Row label={t('progress.week.sleep')}>{sleepText(week, t, number)}</Row>
          {week.waistCm !== undefined && (
            <Row label={t('progress.week.waist')}>
              {`${number(week.waistCm)} ${t('common.cm')}`}
              {week.waistChangeCm !== undefined && ` (${signedNumber(week.waistChangeCm, i18n.language)})`}
            </Row>
          )}
        </dl>
      )}
      {week && week.weekStart === weekStart && week.topSets.length > 0 && (
        <div className="flex flex-col gap-2 text-sm">
          <h3 className="pt-1 text-xs font-semibold tracking-wider text-muted uppercase">{t('progress.week.topSets')}</h3>
          <dl className="flex flex-col gap-2">
            {week.topSets.map((set) => (
              <Row key={set.exerciseId} label={exerciseName(set, i18n.language)}>
                {set.loadKg === undefined ? `${set.reps}` : `${number(set.loadKg)} kg × ${set.reps}`}
                <span className="ml-2 text-xs font-normal text-muted">{t(`progress.week.trend.${set.trend}`)}</span>
              </Row>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}

/** SLP-02c: "7.1 h a night, quality 3.8 (6 of 7 nights)", with only the values that were logged. */
function sleepText(week: WeekSummary, t: TFunction, number: (value: number) => string): string {
  if (week.sleepNights === 0) {
    return t('progress.week.noSleep');
  }
  const averages = [
    week.sleepHoursAverage !== undefined && t('progress.week.sleepHours', { hours: number(week.sleepHoursAverage) }),
    week.sleepQualityAverage !== undefined && t('progress.week.sleepQuality', { quality: number(week.sleepQualityAverage) }),
  ];
  return `${averages.filter(Boolean).join(', ')} ${t('progress.week.sleepNights', { nights: week.sleepNights })}`;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}
