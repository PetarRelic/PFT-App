import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CHART_RANGES, type ChartRange, type Progress } from '../api/progressTypes';
import { Button } from '../ui/Button';
import { formatNumber } from '../ui/numbers';
import { CheckInCard } from './CheckInCard';
import { LogForm } from './LogForm';
import type { ProgressApi } from './progressApi';
import { signedNumber } from './progressText';
import { useProgress } from './useProgress';
import { WeekSummaryCard } from './WeekSummaryCard';
import { WeightChart } from './WeightChart';

/** PROG-02h: the chart needs 2 weights. */
const WEIGHTS_FOR_CHART = 2;

/** UI-1: the trend, the tiles, the check-in, the waist reminder and the weekly summary. */
export function ProgressScreen({ api }: { api: ProgressApi }) {
  const { t } = useTranslation();
  const [range, setRange] = useState<ChartRange>('FOUR_WEEKS');
  const [logging, setLogging] = useState(false);
  const { progress, reload } = useProgress(api, range);
  const checkIn = progress?.checkIn;

  async function answer(weekStart: string, accept: boolean) {
    await api.answerCheckIn(weekStart, accept).catch(() => undefined);
    reload();
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="progress-title">
      <div className="flex items-center justify-between gap-3">
        <h1 id="progress-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
          {t('nav.progress')}
        </h1>
        {!logging && (
          <button type="button" onClick={() => setLogging(true)} className="min-h-11 rounded-pill bg-accent px-5 text-sm font-semibold text-accent-ink">
            {t('progress.log')}
          </button>
        )}
      </div>
      {!progress && <p className="text-muted">{t('common.loading')}</p>}
      {progress && logging && (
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
      )}
      {progress && (
        <>
          <TrendCard progress={progress} range={range} onRange={setRange} />
          <Tiles progress={progress} />
          {checkIn && <CheckInCard checkIn={checkIn} targetKcal={progress.targetKcal} onAnswer={(accept) => void answer(checkIn.weekStart, accept)} />}
          {progress.waistDue && !logging && <WaistCard onLog={() => setLogging(true)} />}
          {progress.firstWeek && progress.lastFinishedWeek && (
            <WeekSummaryCard key={progress.lastFinishedWeek} firstWeek={progress.firstWeek} lastFinishedWeek={progress.lastFinishedWeek} loadWeek={api.getWeekSummary} />
          )}
        </>
      )}
    </section>
  );
}

function TrendCard({ progress, range, onRange }: { progress: Progress; range: ChartRange; onRange: (range: ChartRange) => void }) {
  const { t, i18n } = useTranslation();
  const weights = progress.days.filter((day) => day.weightKg !== undefined).length;
  return (
    <section aria-label={t('progress.average')} className="flex flex-col gap-3 rounded-card bg-surface p-4">
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="flex flex-col">
          <span className="text-sm text-muted">{t('progress.average')}</span>
          {progress.currentAverageKg !== undefined && (
            <span className="font-display text-4xl font-bold tracking-tight">
              <span>{formatNumber(progress.currentAverageKg, i18n.language)}</span> <span className="text-base font-medium">{t('common.kg')}</span>
            </span>
          )}
        </div>
        <div role="group" aria-label={t('progress.range.label')} className="flex gap-1 rounded-pill bg-surface-2 p-1">
          {CHART_RANGES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === range}
              onClick={() => onRange(option)}
              className="min-h-11 min-w-11 rounded-pill px-2.5 text-xs font-semibold text-muted aria-pressed:bg-surface aria-pressed:text-ink"
            >
              {t(`progress.range.${option}`)}
            </button>
          ))}
        </div>
      </div>
      {weights >= WEIGHTS_FOR_CHART ? (
        <WeightChart days={progress.days} goalWeightKg={progress.goalWeightKg} />
      ) : (
        <p className="px-1 text-sm text-muted">{t('progress.empty')}</p>
      )}
    </section>
  );
}

function Tiles({ progress }: { progress: Progress }) {
  const { t, i18n } = useTranslation();
  const signed = (value: number) => signedNumber(value, i18n.language);
  return (
    <div className="grid grid-cols-3 gap-2.5">
      <Tile label={t('progress.tiles.sinceStart')} value={progress.sinceStartKg === undefined ? undefined : `${signed(progress.sinceStartKg)} ${t('common.kg')}`} empty={t('progress.tiles.needWeighIns')} />
      <Tile label={t('progress.tiles.rate')} value={progress.rateKgPerWeek === undefined ? undefined : t('progress.tiles.perWeek', { value: signed(progress.rateKgPerWeek) })} empty={t('progress.tiles.needWeighIns')} />
      <Tile label={t('progress.tiles.waist')} value={progress.waistChangeCm === undefined ? undefined : `${signed(progress.waistChangeCm)} ${t('common.cm')}`} empty={t('progress.tiles.notLogged')} />
    </div>
  );
}

function Tile({ label, value, empty }: { label: string; value?: string; empty: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-card bg-surface px-3 py-3.5">
      <span className="text-xs text-muted">{label}</span>
      {value === undefined ? <span className="text-sm font-semibold text-muted">{empty}</span> : <span className="font-display text-lg font-bold">{value}</span>}
    </div>
  );
}

function WaistCard({ onLog }: { onLog: () => void }) {
  const { t } = useTranslation();
  return (
    <section aria-label={t('progress.waistCard.title')} className="flex flex-col gap-2 rounded-card bg-surface p-5">
      <h2 className="text-[15px] font-semibold">{t('progress.waistCard.title')}</h2>
      <p className="text-sm text-muted">{t('progress.waistCard.howTo')}</p>
      <Button variant="secondary" onClick={onLog} className="self-start">
        {t('progress.waistCard.action')}
      </Button>
    </section>
  );
}
