import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Recipe, SuggestedMeal } from '../api/mealTypes';
import { Button } from '../ui/Button';
import { formatNumber } from '../ui/numbers';
import { MacroLine } from './MacroLine';
import type { MealsApi } from './mealsApi';
import { localName, times } from './mealsText';
import { PortionStepper } from './PortionStepper';
import { Sheet } from './Sheet';

interface MealSheetProps {
  meal: SuggestedMeal;
  canEat: boolean;
  api: Pick<MealsApi, 'getRecipe' | 'addMyMeal'>;
  onAdd: (servings: number, eaten: boolean) => void;
  onClose: () => void;
}

/** UI-7, MEAL-04a: the recipe with its ingredients and steps, a portion, Add, Add as eaten and Save as my meal. */
export function MealSheet({ meal, canEat, api, onAdd, onClose }: MealSheetProps) {
  const { t, i18n } = useTranslation();
  const [servings, setServings] = useState(1);
  const [recipe, setRecipe] = useState<Recipe>();
  const [savedAsMine, setSavedAsMine] = useState(false);
  const isRecipe = meal.origin === 'RECIPE';

  useEffect(() => {
    if (!isRecipe) {
      return;
    }
    let active = true;
    void api
      .getRecipe(meal.id)
      .then((result) => active && setRecipe(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api, meal.id, isRecipe]);

  async function saveAsMine(found: Recipe) {
    await api.addMyMeal({
      name: localName(found, i18n.language),
      mealTypes: found.mealTypes,
      ingredients: found.ingredients.map((ingredient) => ({ foodId: ingredient.id, grams: Math.round(ingredient.grams * servings) })),
    });
    setSavedAsMine(true);
  }

  const steps = recipe ? (i18n.language.startsWith('sr') ? recipe.stepsSr : recipe.stepsEn) : [];
  return (
    <Sheet title={localName(meal, i18n.language)} onClose={onClose}>
      <MacroLine nutrients={times(meal.perServing, servings)} />
      <PortionStepper servings={servings} onChange={setServings} />
      {recipe && (
        <>
          <section aria-label={t('meals.sheet.ingredients')} className="flex flex-col gap-1.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{t('meals.sheet.ingredients')}</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id} className="flex justify-between gap-3">
                  <span>{localName(ingredient, i18n.language)}</span>
                  <span className="font-semibold">
                    {formatNumber(ingredient.grams * servings, i18n.language, 0)} {t('common.g')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label={t('meals.sheet.steps')} className="flex flex-col gap-1.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
              {t('meals.sheet.steps')} · {t('meals.minutes', { minutes: recipe.prepMinutes })}
            </h3>
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        </>
      )}
      <div className="flex flex-col gap-2">
        <Button onClick={() => onAdd(servings, false)}>{t('meals.sheet.add')}</Button>
        <Button variant="secondary" disabled={!canEat} onClick={() => onAdd(servings, true)}>
          {t('meals.sheet.addEaten')}
        </Button>
        {recipe && !savedAsMine && (
          <Button variant="secondary" onClick={() => void saveAsMine(recipe)}>
            {t('meals.sheet.saveMine')}
          </Button>
        )}
        {savedAsMine && <p className="text-center text-sm font-semibold text-good">{t('meals.sheet.savedMine')}</p>}
      </div>
    </Sheet>
  );
}
