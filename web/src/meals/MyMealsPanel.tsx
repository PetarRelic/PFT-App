import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MyMeal } from '../api/mealTypes';
import { useBack } from '../navigation/useBack';
import { Button } from '../ui/Button';
import { MacroLine } from './MacroLine';
import type { MealsApi } from './mealsApi';
import { MyMealEditor } from './MyMealEditor';

type Editing = { meal?: MyMeal };

interface MyMealsPanelProps {
  api: MealsApi;
  /** ORG-10a: whether the editor takes the whole page. */
  onCover?: (covered: boolean) => void;
}

/** UI-8, MEAL-09a: my meals with an editor. */
export function MyMealsPanel({ api, onCover }: MyMealsPanelProps) {
  const { t } = useTranslation();
  const [meals, setMeals] = useState<MyMeal[]>();
  const [editing, showEditing] = useState<Editing>();
  const [version, setVersion] = useState(0);
  const setEditing = (next?: Editing) => {
    showEditing(next);
    onCover?.(next !== undefined);
  };
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useBack(() => setEditing(undefined), editing !== undefined);

  useEffect(() => {
    let active = true;
    void api
      .listMyMeals()
      .then((myMeals) => active && setMeals(myMeals))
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
    <div className="flex flex-col gap-4">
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
    </div>
  );
}
