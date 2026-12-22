import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { FoodEntry, MealType, MyMealRequest } from '../api/mealTypes';
import { Button } from '../ui/Button';
import { aiFoodProblemOf, type AiFoodProblem } from './aiFoodProblem';
import { ingredientsOf } from './mealDraft';
import { ProblemText } from './ProblemText';

/** MEAL-09a. */
const MAX_NAME_LENGTH = 60;
const MAX_INGREDIENTS = 20;

interface LoggedMealProps {
  entries: FoodEntry[];
  mealType: MealType;
  saveAsMyMeal: (meal: MyMealRequest) => Promise<unknown>;
  onDone: () => void;
}

/** AIL-10: after Confirm, the draft can become a my meal, logged next time with one tap and no AI. */
export function LoggedMeal({ entries, mealType, saveAsMyMeal, onDone }: LoggedMealProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<AiFoodProblem>();
  const ingredients = ingredientsOf(entries);
  const canSave = !saved && ingredients.length <= MAX_INGREDIENTS;

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(undefined);
    try {
      await saveAsMyMeal({ name: name.trim(), mealTypes: [mealType], ingredients });
      setSaved(true);
    } catch (error) {
      setProblem(aiFoodProblemOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p role="status" className="text-base font-semibold text-good">
        {t('aiFood.logged', { meal: t(`meals.types.${mealType}`).toLocaleLowerCase(i18n.language) })}
      </p>
      {canSave && (
        <form onSubmit={(event) => void save(event)} className="flex flex-col gap-2 rounded-card bg-surface p-4">
          <p className="text-sm text-muted">{t('aiFood.saveHint')}</p>
          <label htmlFor={id} className="text-[15px] font-semibold">
            {t('meals.my.name')}
          </label>
          <input
            id={id}
            value={name}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
            className="min-h-12 rounded-control border border-line bg-bg px-4 text-base"
          />
          <Button type="submit" variant="secondary" disabled={busy || name.trim() === ''}>
            {t('meals.sheet.saveMine')}
          </Button>
          <ProblemText problem={problem} />
        </form>
      )}
      {saved && (
        <p role="status" className="text-sm font-semibold text-good">
          {t('meals.sheet.savedMine')}
        </p>
      )}
      <Button onClick={onDone}>{t('aiFood.done')}</Button>
    </>
  );
}
