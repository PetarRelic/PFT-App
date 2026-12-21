import { useTranslation } from 'react-i18next';
import type { RestTimerControls } from './useRestTimer';
import { REST_STEP_SECONDS, type NextUp, type RestTimer } from './restRules';

/** m:ss, as on the Workout screen ("2:00"). */
export function clockText(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** TMR-2 to TMR-4, TMR-10: the dark bar at the bottom of the Workout screen, as in the mock-up. */
export function RestTimerBar({ controls }: { controls: RestTimerControls }) {
  const { t, i18n } = useTranslation();
  const { timer, phase } = controls;
  if (!timer || !phase) {
    return null;
  }
  const button = 'min-h-12 rounded-pill font-semibold text-[15px]';
  return (
    <section aria-label={t('gym.rest.label')} className="motion-sheet mt-3 flex flex-col gap-3 rounded-[28px] bg-ink p-4 text-bg">
      <p className="sr-only" aria-live="polite">
        {phase.kind === 'rest' ? t('gym.rest.started', { time: clockText(timer.seconds) }) : goText(timer.next, t, i18n.language)}
      </p>
      {phase.kind === 'rest' ? (
        <>
          <div className="flex items-center justify-between gap-3" aria-hidden="true">
            <div className="flex flex-col">
              <span className="text-[13px] opacity-80">{t('gym.rest.rest')}</span>
              <span className="font-display text-[44px] leading-none font-bold tracking-tight tabular-nums">{clockText(phase.leftSeconds)}</span>
            </div>
            <NextLine next={timer.next} />
          </div>
          <div className="h-1.5 overflow-hidden rounded-pill bg-muted" aria-hidden="true">
            <div className="h-1.5 rounded-pill bg-accent" style={{ width: `${Math.round(phase.progress * 100)}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" aria-label={t('gym.rest.lessLabel')} onClick={() => controls.adjust(-REST_STEP_SECONDS)} className={`${button} border border-muted`}>
              {t('gym.rest.less')}
            </button>
            <button type="button" aria-label={t('gym.rest.moreLabel')} onClick={() => controls.adjust(REST_STEP_SECONDS)} className={`${button} border border-muted`}>
              {t('gym.rest.more')}
            </button>
            <button type="button" onClick={controls.close} className={`${button} bg-accent text-accent-ink`}>
              {t('gym.rest.skip')}
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col" aria-hidden="true">
            <span className="font-display text-2xl leading-tight font-bold">{goText(timer.next, t, i18n.language)}</span>
            {phase.overSeconds > 0 && <span className="text-[13px] opacity-80">{t('gym.rest.overAgo', { time: clockText(phase.overSeconds) })}</span>}
          </div>
          <button type="button" onClick={controls.close} className={`${button} shrink-0 bg-accent px-5 text-accent-ink`}>
            {t('gym.rest.close')}
          </button>
        </div>
      )}
    </section>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

function nextName(next: Extract<NextUp, { kind: 'exercise' }>, language: string): string {
  return language.startsWith('sr') ? next.nameSr : next.nameEn;
}

function goText(next: NextUp, t: Translate, language: string): string {
  return next.kind === 'set' ? t('gym.rest.goSet', { number: next.number, of: next.of }) : t('gym.rest.goExercise', { name: nextName(next, language) });
}

function NextLine({ next }: { next: RestTimer['next'] }) {
  const { t, i18n } = useTranslation();
  if (next.kind === 'exercise') {
    return <span className="text-right text-[13px] opacity-80">{t('gym.rest.nextExercise', { name: nextName(next, i18n.language) })}</span>;
  }
  const load = next.kg && next.reps ? t('gym.rest.load', { kg: next.kg, reps: next.reps }) : next.reps ? t('gym.rest.reps', { reps: next.reps }) : '';
  return (
    <span className="text-right text-[13px] opacity-80">
      {t('gym.rest.nextSet', { number: next.number, of: next.of })}
      {load && (
        <>
          <br />
          {load}
        </>
      )}
    </span>
  );
}
