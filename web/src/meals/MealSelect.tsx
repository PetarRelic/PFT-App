import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { MealType } from '../api/mealTypes';
import { SelectArrow } from '../ui/SelectArrow';
import { SELECT_CONTROL } from '../ui/selectLook';

interface MealSelectProps {
  slots: MealType[];
  value: MealType;
  onChange: (mealType: MealType) => void;
}

/** AIL-3, ORG-7d: the meal that a food goes to. */
export function MealSelect({ slots, value, onChange }: MealSelectProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {t('aiFood.meal')}
      </label>
      <div className="relative">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value as MealType)} className={`${SELECT_CONTROL} appearance-none pr-9`}>
          {slots.map((slot) => (
            <option key={slot} value={slot}>
              {t(`meals.types.${slot}`)}
            </option>
          ))}
        </select>
        <SelectArrow />
      </div>
    </div>
  );
}
