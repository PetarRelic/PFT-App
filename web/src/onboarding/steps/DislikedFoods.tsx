import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Food } from '../../api/mealTypes';
import type { FoodGroup } from '../../api/types';
import { FoodPicker } from '../../meals/FoodPicker';
import type { FoodLookup } from '../../meals/mealsApi';
import { localName } from '../../meals/mealsText';

export interface FoodPicks {
  dislikedFoods: Food[];
  exceptions: Food[];
}

function idsOf(key: string): string[] {
  return key === '' ? [] : key.split(',');
}

/** Loads the foods behind saved ids, so the chips show their names. */
export function useFoodPicks(foods: FoodLookup | undefined, dislikedIds: string[] = [], exceptionIds: string[] = []) {
  const [picks, setPicks] = useState<FoodPicks>({ dislikedFoods: [], exceptions: [] });
  const dislikedKey = dislikedIds.join(',');
  const exceptionKey = exceptionIds.join(',');

  useEffect(() => {
    const disliked = idsOf(dislikedKey);
    const excepted = idsOf(exceptionKey);
    if (!foods || disliked.length + excepted.length === 0) {
      return;
    }
    let active = true;
    void foods
      .getFoods([...disliked, ...excepted])
      .then((found) => {
        if (active) {
          setPicks({
            dislikedFoods: found.filter((food) => disliked.includes(food.id)),
            exceptions: found.filter((food) => excepted.includes(food.id)),
          });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [foods, dislikedKey, exceptionKey]);

  return [picks, setPicks] as const;
}

interface DislikedFoodsProps {
  foods: FoodLookup;
  dislikedGroups: FoodGroup[];
  picks: FoodPicks;
  onChange: (picks: FoodPicks) => void;
}

/** PRF-04e, PRF-04f, UI-10: single foods to leave out, and foods still eaten from a disliked group. */
export function DislikedFoods({ foods, dislikedGroups, picks, onChange }: DislikedFoodsProps) {
  const { t, i18n } = useTranslation();
  const chosen = (food: Food) => picks.dislikedFoods.some((item) => item.id === food.id) || picks.exceptions.some((item) => item.id === food.id);
  const inDislikedGroup = (food: Food) => (dislikedGroups as string[]).includes(food.category);
  const groupNames = dislikedGroups.map((group) => t(`onboarding.food.groups.${group}`).toLocaleLowerCase(i18n.language)).join(', ');

  return (
    <div className="flex flex-col gap-4">
      <Chips
        legend={t('onboarding.food.dislikedFoods')}
        items={picks.dislikedFoods}
        onRemove={(food) => onChange({ ...picks, dislikedFoods: picks.dislikedFoods.filter((item) => item.id !== food.id) })}
      />
      <FoodPicker
        label={t('onboarding.food.addDisliked')}
        search={foods.searchFoods}
        accept={(food) => !chosen(food) && !inDislikedGroup(food)}
        onPick={(food) => onChange({ ...picks, dislikedFoods: [...picks.dislikedFoods, food] })}
      />
      {dislikedGroups.length > 0 && (
        <>
          <Chips
            legend={t('onboarding.food.exceptions', { groups: groupNames })}
            items={picks.exceptions}
            onRemove={(food) => onChange({ ...picks, exceptions: picks.exceptions.filter((item) => item.id !== food.id) })}
          />
          <FoodPicker
            label={t('onboarding.food.addException')}
            search={foods.searchFoods}
            accept={(food) => !chosen(food) && inDislikedGroup(food)}
            onPick={(food) => onChange({ ...picks, exceptions: [...picks.exceptions, food] })}
          />
        </>
      )}
    </div>
  );
}

function Chips({ legend, items, onRemove }: { legend: string; items: Food[]; onRemove: (food: Food) => void }) {
  const { t, i18n } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-1 text-[15px] font-semibold">{legend}</legend>
      {items.length === 0 && <span className="text-sm text-muted">{t('onboarding.food.noneChosen')}</span>}
      <div className="flex flex-wrap gap-2">
        {items.map((food) => {
          const name = localName(food, i18n.language);
          return (
            <span key={food.id} className="flex min-h-11 items-center gap-1 rounded-pill border-2 border-accent bg-tint pl-4 text-sm font-semibold">
              {name}
              <button type="button" aria-label={t('meals.remove', { name })} onClick={() => onRemove(food)} className="min-h-11 min-w-11 rounded-pill font-bold">
                ×
              </button>
            </span>
          );
        })}
      </div>
    </fieldset>
  );
}
