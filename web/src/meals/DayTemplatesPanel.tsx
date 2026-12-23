import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayKind, MealDay, MealTemplate } from '../api/mealTypes';
import { Button } from '../ui/Button';
import { FormProblem } from '../ui/fields';
import { dayLabel } from '../workout/gymText';
import type { MealsApi } from './mealsApi';

const DAY_KINDS: DayKind[] = ['TRAINING', 'REST'];

interface DayTemplatesPanelProps {
  api: Pick<MealsApi, 'listMealTemplates' | 'saveMealTemplate' | 'deleteMealTemplate'>;
  /** ORG-10b: the day that was open in Food. */
  day?: MealDay;
}

/** MEAL-10, ORG-10b: the training day and rest day templates, and saving the open day as one of them. */
export function DayTemplatesPanel({ api, day }: DayTemplatesPanelProps) {
  const { t, i18n } = useTranslation();
  const [templates, setTemplates] = useState<MealTemplate[]>([]);
  const [version, setVersion] = useState(0);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const kindInText = (kind: DayKind) => t(`meals.dayKind.${kind}`).toLocaleLowerCase(i18n.language);

  useEffect(() => {
    let active = true;
    void api
      .listMealTemplates()
      .then((loaded) => active && setTemplates(loaded))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [api, version]);

  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setSaved(false);
    setFailed(false);
    try {
      await action();
      setVersion((current) => current + 1);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {day && (
        <section aria-label={t('meals.template.openDay', { day: dayLabel(day.date, i18n.language) })} className="flex flex-col gap-3 rounded-card bg-surface p-5">
          <p className="text-sm text-muted">{t('meals.template.openDay', { day: dayLabel(day.date, i18n.language) })}</p>
          <Button disabled={day.entries.length === 0} onClick={() => void run(() => api.saveMealTemplate(day.dayKind, day.date)).then(setSaved)}>
            {t('meals.template.save', { kind: kindInText(day.dayKind) })}
          </Button>
          {day.entries.length === 0 && <p className="text-sm text-muted">{t('meals.template.empty')}</p>}
          {saved && (
            <p role="status" className="text-sm font-semibold text-good">
              {t('meals.template.saved', { kind: kindInText(day.dayKind) })}
            </p>
          )}
        </section>
      )}
      <FormProblem message={failed ? t('common.unknownError') : undefined} />
      <section aria-label={t('meals.template.title')} className="flex flex-col gap-2 rounded-card bg-surface p-5">
        <p className="text-sm text-muted">{t('meals.template.howTo')}</p>
        {DAY_KINDS.map((kind) => (
          <TemplateRow key={kind} kind={kind} template={templates.find((template) => template.dayKind === kind)} onDelete={() => void run(() => api.deleteMealTemplate(kind))} />
        ))}
      </section>
    </div>
  );
}

function TemplateRow({ kind, template, onDelete }: { kind: DayKind; template?: MealTemplate; onDelete: () => void }) {
  const { t } = useTranslation();
  const name = t(`meals.dayKind.${kind}`);
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-t border-line pt-2">
      <span className="flex flex-col">
        <span className="text-sm font-semibold">{name}</span>
        <span className="text-xs text-muted">{template ? t('meals.template.meals', { count: template.entries.length }) : t('meals.template.none')}</span>
      </span>
      {template && (
        <button type="button" aria-label={t('meals.template.delete', { kind: name })} onClick={onDelete} className="min-h-12 rounded-pill bg-surface-2 px-3 text-sm font-semibold">
          {t('meals.template.deleteShort')}
        </button>
      )}
    </div>
  );
}
