import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '../ui/numbers';
import { CheckInCard } from './CheckInCard';
import { LogForm } from './LogForm';
import type { ProgressApi } from './progressApi';
import { useProgress } from './useProgress';

/** UI-3: today's weight and steps, and the check-in when it suggests a change (PROG-04a). */
export function TodayProgressCard({ api }: { api: ProgressApi }) {
  const { t, i18n } = useTranslation();
  const [logging, setLogging] = useState(false);
  const { progress, reload } = useProgress(api, 'FOUR_WEEKS');
  if (!progress) {
    return null;
  }
  const todayLog = progress.days.find((day) => day.date === progress.today);
  const number = (value: number) => formatNumber(value, i18n.language);
  const { checkIn } = progress;

  async function answer(weekStart: string, accept: boolean) {
    await api.answerCheckIn(weekStart, accept).catch(() => undefined);
    reload();
  }

  return (
    <>
      {checkIn?.suggestion && (
        <CheckInCard checkIn={checkIn} targetKcal={progress.targetKcal} onAnswer={(accept) => void answer(checkIn.weekStart, accept)} />
      )}
      {logging ? (
        <LogForm
          today={progress.today}
          days={progress.days}
          latestWeightKg={progress.latestWeightKg}
          save={api.saveDayLog}
          remove={api.deleteDayLog}
          onDone={() => {
            setLogging(false);
            reload();
          }}
          onCancel={() => setLogging(false)}
        />
      ) : (
        <section aria-label={t('progress.today.title')} className="flex items-center justify-between gap-3 rounded-card bg-surface p-5">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted">{t('progress.today.weight')}</span>
            {todayLog?.weightKg !== undefined && (
              <span className="font-display text-2xl font-bold">{`${number(todayLog.weightKg)} ${t('common.kg')}`}</span>
            )}
            <span className="text-sm">
              {todayLog?.steps === undefined
                ? t('progress.today.noSteps', { target: number(progress.stepTarget) })
                : t('progress.today.steps', { steps: number(todayLog.steps), target: number(progress.stepTarget) })}
            </span>
          </div>
          <button type="button" onClick={() => setLogging(true)} className="min-h-11 rounded-pill bg-accent px-4 text-sm font-semibold text-accent-ink">
            {todayLog?.weightKg === undefined ? t('progress.today.logWeight') : t('progress.today.edit')}
          </button>
        </section>
      )}
    </>
  );
}
