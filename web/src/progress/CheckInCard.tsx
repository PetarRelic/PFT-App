import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import type { CheckIn } from '../api/progressTypes';
import { formatNumber } from '../ui/numbers';
import { shortDate, weekEnd } from './progressText';

interface CheckInCardProps {
  checkIn: CheckIn;
  /** The current calorie target, for results that change nothing. */
  targetKcal: number;
  onAnswer: (accept: boolean) => void;
}

const GOOD_NEWS: ReadonlySet<CheckIn['result']> = new Set(['ON_TRACK', 'SLOW_BUT_OK', 'RECOMPOSITION', 'GOAL_REACHED']);

/** PROG-04, CHK: the result of the weekly check-in, its suggestion with Accept and Not now, or the answer given. */
export function CheckInCard({ checkIn, targetKcal, onAnswer }: CheckInCardProps) {
  const { t, i18n } = useTranslation();
  const number = (value: number, digits = 1) => formatNumber(value, i18n.language, digits);
  const latestRate = checkIn.ratesPercent?.[1];
  const good = GOOD_NEWS.has(checkIn.result);
  const { suggestion } = checkIn;

  return (
    <section
      aria-label={t(titleKey(checkIn), { rate: number(latestRate ?? 0, 2) })}
      className={`flex flex-col gap-3 rounded-card p-5 ${good ? 'bg-good/15' : 'bg-tint'}`}
    >
      <span className="text-xs font-semibold tracking-wider text-muted uppercase">
        {t('progress.checkIn.eyebrow', { from: shortDate(checkIn.weekStart, i18n.language), to: shortDate(weekEnd(checkIn.weekStart), i18n.language) })}
      </span>
      <p className="font-display text-xl leading-snug font-bold">{t(titleKey(checkIn), { rate: number(latestRate ?? 0, 2) })}</p>
      <p className="text-sm">{body(checkIn, targetKcal, t, number)}</p>
      {checkIn.waiting && <p className="text-sm text-muted">{t('progress.checkIn.waiting')}</p>}
      {checkIn.newWeight && (
        <p className="text-sm font-semibold">
          {t('progress.checkIn.newWeight', { kg: number(checkIn.newWeight.weightKg), kcal: number(checkIn.newWeight.targetKcal, 0) })}
        </p>
      )}
      {suggestion && checkIn.answer === 'ACCEPTED' && (
        <p className="text-sm font-semibold">
          {suggestion.stepChange > 0
            ? t('progress.checkIn.acceptedSteps', { steps: number(suggestion.stepTarget, 0) })
            : t('progress.checkIn.accepted', { kcal: number(suggestion.targetKcal, 0) })}
        </p>
      )}
      {suggestion && checkIn.answer === 'DISMISSED' && <p className="text-sm text-muted">{t('progress.checkIn.dismissed')}</p>}
      {suggestion && !checkIn.answer && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onAnswer(true)} className="min-h-11 rounded-pill bg-accent px-5 text-sm font-semibold text-accent-ink">
            {t('progress.checkIn.accept')}
          </button>
          <button type="button" onClick={() => onAnswer(false)} className="min-h-11 rounded-pill border border-line bg-surface px-5 text-sm font-semibold">
            {t('progress.checkIn.notNow')}
          </button>
        </div>
      )}
    </section>
  );
}

function titleKey(checkIn: CheckIn): string {
  if (checkIn.result === 'ON_TRACK' && !((checkIn.ratesPercent?.[1] ?? 0) > 0)) {
    return 'progress.checkIn.ON_TRACK.titleNoRate';
  }
  return `progress.checkIn.${checkIn.result}.title`;
}

function body(
  checkIn: CheckIn,
  targetKcal: number,
  t: TFunction,
  number: (value: number, digits?: number) => string,
): string {
  const { suggestion } = checkIn;
  switch (checkIn.result) {
    case 'TOO_FAST':
    case 'TOO_SLOW':
    case 'FLOOR_REACHED':
      return suggestion
        ? t(`progress.checkIn.${checkIn.result}.body`, { kcal: number(suggestion.targetKcal, 0), steps: number(suggestion.stepTarget, 0) })
        : t('progress.checkIn.noChange', { kcal: number(targetKcal, 0) });
    case 'INSUFFICIENT_DATA':
      return t('progress.checkIn.INSUFFICIENT_DATA.body', { count: checkIn.weighInsNeeded ?? 4 });
    case 'SLOW_BUT_OK':
      return `${t('progress.checkIn.SLOW_BUT_OK.body', { rate: number(checkIn.ratesPercent?.[1] ?? 0, 2) })} ${t('progress.checkIn.noChange', { kcal: number(targetKcal, 0) })}`;
    case 'ON_TRACK':
      return t('progress.checkIn.noChange', { kcal: number(targetKcal, 0) });
    default:
      return t(`progress.checkIn.${checkIn.result}.body`);
  }
}
