import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ALLERGENS, FOOD_GROUPS, type Allergen, type CarbStyle, type DietType, type FoodChoice, type FoodGroup } from '../../api/types';
import type { FoodLookup } from '../../meals/mealsApi';
import { CheckboxList, ChoiceList } from '../../ui/fields';
import { useSave } from '../useSave';
import { DislikedFoods, useFoodPicks } from './DislikedFoods';
import { StepForm } from './StepForm';
import type { StepProps } from './types';

/** PRF-04e: a vegetarian diet already leaves these out. */
const MEAT_GROUPS: readonly FoodGroup[] = ['RED_MEAT', 'PORK', 'POULTRY', 'OFFAL'];
const MEAL_CHOICES = ['3', '4', '5'] as const;

/** Step 4, PRF-04. With a food lookup it also asks for disliked single foods and exceptions (PRF-04e, PRF-04f, UI-10). */
export function FoodStep({ initial, submitLabel, onSave, onStop, foods }: StepProps<FoodChoice> & { foods?: FoodLookup }) {
  const { t } = useTranslation();
  const [diet, setDiet] = useState<DietType>(initial?.dietType ?? 'OMNIVORE');
  const [allergies, setAllergies] = useState<Allergen[]>(initial?.allergies ?? []);
  const [dislikes, setDislikes] = useState<FoodGroup[]>(initial?.dislikedGroups ?? []);
  const [meals, setMeals] = useState<(typeof MEAL_CHOICES)[number]>(
    (String(initial?.mealsPerDay ?? 4) as (typeof MEAL_CHOICES)[number]),
  );
  const [carbStyle, setCarbStyle] = useState<CarbStyle>(initial?.carbStyle ?? 'BALANCED');
  const [picks, setPicks] = useFoodPicks(foods, initial?.dislikedFoods, initial?.exceptions);
  const { save, saving, fields, general } = useSave(onSave, onStop);
  const vegetarian = diet === 'VEGETARIAN';
  const dislikedGroups = vegetarian ? dislikes.filter((group) => !MEAT_GROUPS.includes(group)) : dislikes;

  function submit() {
    const exceptions = picks.exceptions.filter((food) => (dislikedGroups as string[]).includes(food.category));
    void save({
      dietType: diet,
      allergies,
      dislikedGroups,
      mealsPerDay: Number(meals),
      carbStyle,
      dislikedFoods: picks.dislikedFoods.map((food) => food.id),
      exceptions: exceptions.map((food) => food.id),
    });
  }

  return (
    <StepForm submitLabel={submitLabel} saving={saving} general={general} onSubmit={submit}>
      <ChoiceList
        legend={t('onboarding.food.diet')}
        columns
        value={diet}
        onChange={setDiet}
        choices={(['OMNIVORE', 'VEGETARIAN'] as const).map((value) => ({ value, label: t(`onboarding.food.${value}`) }))}
      />
      <CheckboxList
        legend={t('onboarding.food.allergies')}
        values={allergies}
        onChange={setAllergies}
        choices={ALLERGENS.map((value) => ({ value, label: t(`onboarding.food.${value}`) }))}
      />
      <CheckboxList
        legend={t('onboarding.food.dislikes')}
        hint={t('onboarding.food.dislikesHint')}
        values={dislikedGroups}
        onChange={setDislikes}
        disabled={vegetarian ? MEAT_GROUPS : []}
        choices={FOOD_GROUPS.map((value) => ({
          value,
          label: t(`onboarding.food.groups.${value}`),
          hint: vegetarian && MEAT_GROUPS.includes(value) ? t('onboarding.food.notNeeded') : undefined,
        }))}
      />
      {foods && <DislikedFoods foods={foods} dislikedGroups={dislikedGroups} picks={picks} onChange={setPicks} />}
      {(fields.dislikedFoods || fields.exceptions) && <p className="text-sm font-medium text-link">{t('onboarding.food.foodsInvalid')}</p>}
      <ChoiceList
        legend={t('onboarding.food.meals')}
        columns
        value={meals}
        onChange={setMeals}
        error={fields.mealsPerDay}
        choices={MEAL_CHOICES.map((value) => ({ value, label: value }))}
      />
      <ChoiceList
        legend={t('onboarding.food.carbStyle')}
        value={carbStyle}
        onChange={setCarbStyle}
        choices={(['BALANCED', 'LOW_CARB'] as const).map((value) => ({
          value,
          label: t(`onboarding.food.${value}`),
          hint: t(`onboarding.food.${value}_hint`),
        }))}
      />
    </StepForm>
  );
}
