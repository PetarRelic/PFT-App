import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DayKind, MealTemplate, MyMeal } from '../api/mealTypes';
import { useBack } from '../navigation/useBack';
import { Button } from '../ui/Button';
import { MacroLine } from './MacroLine';
import type { MealsApi } from './mealsApi';
import { MyMealEditor } from './MyMealEditor';

const DAY_KINDS: DayKind[] = ['TRAINING', 'REST'];

type Editing = { meal?: MyMeal };

/** UI-8, MEAL-09a, MEAL-10c: my meals with an editor, and the two day templates. */
export function MyMealsPanel({ api, onBack }: { api: MealsApi; onBack: () => void }) {
  const { t } = useTranslation();
  const [meals, setMeals] = useState<MyMeal[]>();
  const [templates, setTemplates] = useState<MealTemplate[]>([]);
  const [editing, setEditing] = useState<Editing>();
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useBack(() => setEditing(undefined), editing !== undefined);

  useEffect(() => {
    let active = true;
    void Promise.all([api.listMyMeals(), api.listMealTemplates()])
      .then(([myMeals, saved]) => {
        if (active) {
          setMeals(myMeals);
          setTemplates(saved);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api, version]);

  async function run(action: () => Promise<unknown>) {
    await action().catch(() => undefined);
    reload();
  }

  if (editing) {
    return (
      <MyMealEditor
        api={api}
        meal={editing.meal}
        onDone={() => {
          setEditing(undefined);
          reload();
        }}
        onCancel={() => setEditing(undefined)}
      />
    );
  }
  return (
    <section className="flex flex-col gap-4" aria-labelledby="my-meals-title">
      <div className="flex items-center justify-between gap-3">
        <h1 id="my-meals-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
          {t('meals.my.title')}
        </h1>
        <button type="button" onClick={onBack} className="min-h-12 rounded-pill border border-line bg-surface px-4 text-[13px] font-semibold">
          {t('meals.my.back')}
        </button>
      </div>
      <Button onClick={() => setEditing({})}>{t('meals.my.new')}</Button>
      {!meals && <p className="text-muted">{t('common.loading')}</p>}
      {meals?.length === 0 && <p className="text-sm text-muted">{t('meals.my.empty')}</p>}
      {meals && meals.length > 0 && (
        <ul aria-label={t('meals.my.title')} className="flex flex-col gap-2">
          {meals.map((meal) => (
            <li key={meal.id} className="flex items-center justify-between gap-3 rounded-card bg-surface p-4">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[15px] font-semibold">{meal.name}</span>
                <span className="text-xs text-muted">{meal.mealTypes.map((type) => t(`meals.types.${type}`)).join(', ')}</span>
                <MacroLine nutrients={meal.perServing} />
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button type="button" aria-label={t('meals.my.edit', { name: meal.name })} onClick={() => setEditing({ meal })} className="min-h-12 rounded-pill bg-surface-2 px-3 text-sm font-semibold">
                  {t('common.edit')}
                </button>
                <button type="button" aria-label={t('meals.my.delete', { name: meal.name })} onClick={() => void run(() => api.deleteMyMeal(meal.id))} className="min-h-12 min-w-12 rounded-pill bg-surface-2 font-bold">
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <section aria-label={t('meals.template.title')} className="flex flex-col gap-2 rounded-card bg-surface p-5">
        <h2 className="text-[15px] font-semibold">{t('meals.template.title')}</h2>
        <p className="text-sm text-muted">{t('meals.template.howTo')}</p>
        {DAY_KINDS.map((kind) => {
          const template = templates.find((saved) => saved.dayKind === kind);
          const name = t(`meals.dayKind.${kind}`);
          return (
            <div key={kind} className="flex items-center justify-between gap-3 border-t border-line pt-2">
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{name}</span>
                <span className="text-xs text-muted">{template ? t('meals.template.meals', { count: template.entries.length }) : t('meals.template.none')}</span>
              </span>
              {template && (
                <button type="button" aria-label={t('meals.template.delete', { kind: name })} onClick={() => void run(() => api.deleteMealTemplate(kind))} className="min-h-12 rounded-pill bg-surface-2 px-3 text-sm font-semibold">
                  {t('meals.template.deleteShort')}
                </button>
              )}
            </div>
          );
        })}
      </section>
    </section>
  );
}
