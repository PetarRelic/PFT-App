import { useTranslation } from 'react-i18next';
import type { DayKind } from '../api/mealTypes';
import type { DayMacros, Targets } from '../api/types';
import { formatDate, formatNumber } from '../ui/numbers';

function sameDay(a: DayMacros, b: DayMacros) {
  return a.kcal === b.kcal && a.proteinG === b.proteinG && a.fatG === b.fatG && a.carbsG === b.carbsG;
}

function MacroRow({ title, day }: { title?: string; day: DayMacros }) {
  const { t, i18n } = useTranslation();
  const macros = [
    { key: 'protein', grams: day.proteinG, color: 'bg-protein' },
    { key: 'fat', grams: day.fatG, color: 'bg-fat' },
    { key: 'carbs', grams: day.carbsG, color: 'bg-carbs' },
  ] as const;
  return (
    <div className="flex flex-col gap-2">
      {title && (
        <span className="text-sm font-semibold text-muted">
          {title} · {formatNumber(day.kcal, i18n.language)} {t('common.kcal')}
        </span>
      )}
      <dl className="grid grid-cols-3 gap-2">
        {macros.map((macro) => (
          <div key={macro.key} className="flex flex-col gap-1 rounded-control bg-surface-2 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted">
              <span aria-hidden="true" className={`size-2 rounded-full ${macro.color}`} />
              {t(`onboarding.summary.${macro.key}`)}
            </dt>
            <dd className="font-display text-xl font-bold">
              {macro.grams} {t('common.g')}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface Headline {
  labelKey: string;
  kcal: number;
  showAverage: boolean;
}

/** GYM-02g: today's target leads when training and rest days differ; otherwise one number, daily or average. */
function headlineFor(targets: Targets, oneDayType: boolean, todayKind?: DayKind): Headline {
  if (oneDayType) return { labelKey: 'onboarding.summary.dailyTarget', kcal: targets.targetKcal, showAverage: false };
  if (todayKind === 'TRAINING') return { labelKey: 'onboarding.summary.todayTraining', kcal: targets.trainingDay.kcal, showAverage: true };
  if (todayKind === 'REST') return { labelKey: 'onboarding.summary.todayRest', kcal: targets.restDay.kcal, showAverage: true };
  return { labelKey: 'onboarding.summary.averagePerDay', kcal: targets.targetKcal, showAverage: false };
}

/** PRF-00e: daily calories, macros, goal date, weekly loss and plain-word notes for any flag. */
export function TargetsCard({ targets, trainingDays, todayKind }: { targets: Targets; trainingDays?: number; todayKind?: DayKind }) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const oneDayType = sameDay(targets.trainingDay, targets.restDay);
  const headline = headlineFor(targets, oneDayType, todayKind);
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-5">
      <div className="flex items-end justify-between gap-3 rounded-[20px] bg-ink px-5 py-4 text-bg">
        <div className="flex flex-col">
          <div role="group" aria-label={t(headline.labelKey)} className="flex flex-col">
            <span className="text-xs font-semibold tracking-wider uppercase opacity-75">{t(headline.labelKey)}</span>
            <span className="font-display text-4xl font-bold">
              {formatNumber(headline.kcal, language)} <span className="text-lg">{t('common.kcal')}</span>
            </span>
          </div>
          {headline.showAverage && (
            <span className="text-xs font-semibold opacity-75">{t('onboarding.summary.averageLine', { kcal: formatNumber(targets.targetKcal, language) })}</span>
          )}
        </div>
        <div className="flex flex-col text-right">
          <span className="text-xs font-semibold tracking-wider uppercase opacity-75">{t('onboarding.summary.goalDate')}</span>
          <span className="font-display text-lg font-bold">
            {targets.goalDate ? formatDate(targets.goalDate, language) : t('onboarding.goal.noDate')}
          </span>
        </div>
      </div>
      {oneDayType ? (
        <MacroRow day={targets.trainingDay} />
      ) : (
        <>
          <MacroRow title={t('onboarding.summary.trainingDay')} day={targets.trainingDay} />
          <MacroRow title={t('onboarding.summary.restDay')} day={targets.restDay} />
        </>
      )}
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="flex flex-col">
          <dt className="text-muted">{t('onboarding.summary.weeklyLoss')}</dt>
          <dd className="font-semibold">{t('onboarding.goal.perWeek', { kg: formatNumber(targets.expectedWeeklyLossKg, language, 2) })}</dd>
        </div>
        {trainingDays !== undefined && (
          <div className="flex flex-col">
            <dt className="text-muted">{t('onboarding.summary.trainingDays')}</dt>
            <dd className="font-semibold">{trainingDays}</dd>
          </div>
        )}
      </dl>
      {targets.flags.length > 0 && (
        <ul className="flex flex-col gap-2 text-sm">
          {targets.flags.map((flag) => (
            <li key={flag} className="rounded-control bg-tint px-3 py-2">
              {t(`onboarding.summary.flags.${flag}`)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
