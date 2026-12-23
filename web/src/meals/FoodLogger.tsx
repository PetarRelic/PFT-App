import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAiConsent } from '../aiFood/aiConsent';
import { AiConsentSheet } from '../aiFood/AiConsentSheet';
import { DescribeMeal } from '../aiFood/DescribeMeal';
import { MealDraftSheet } from '../aiFood/MealDraftSheet';
import type { AiDraft } from '../api/aiFoodLogTypes';
import type { EntryRequest, Food, MealDay, MealType } from '../api/mealTypes';
import { FoodSearchSheet } from './FoodSearchSheet';
import type { MealsApi } from './mealsApi';
import { canEat } from './mealsText';
import { Sheet } from './Sheet';

export type FoodWay = 'describe' | 'search';
type OpenSheet = { kind: 'allowAi' } | { kind: 'describe' } | { kind: 'draft'; draft: AiDraft } | { kind: 'search' };

interface FoodLoggerProps {
  api: Pick<MealsApi, 'searchFoods' | 'draftMealFromText' | 'confirmMealDraft' | 'addMyMeal'>;
  way: FoodWay;
  day: MealDay;
  mealType: MealType;
  /** ORG-3c: whose Allow for the AI counts on this phone. */
  account: string;
  /** AIL-2: what I wrote stays when the sheet closes, until it is logged. */
  mealText: string;
  onMealTextChange: (text: string) => void;
  /** UI-14: a food just scanned, shown chosen. */
  scannedFood?: Food;
  /** ORG-7d: a choice of meal for the searched or scanned food. */
  mealChoice?: ReactNode;
  problem?: string;
  onAdd: (request: Omit<EntryRequest, 'mealType'>) => void;
  /** A described meal was logged, as this meal. Its sheet stays open to offer saving it as my meal. */
  onDescribedLogged: (mealType: MealType) => void;
  onClose: () => void;
}

/** ORG-3, ORG-7d: the sheets that log a food, the same from Food and from the Log button. */
export function FoodLogger(props: FoodLoggerProps) {
  const { api, way, day, mealType, account, mealText, onMealTextChange, onDescribedLogged, onAdd, onClose } = props;
  const { t, i18n } = useTranslation();
  const ai = useAiConsent(account);
  const [sheet, setSheet] = useState<OpenSheet>({ kind: way === 'describe' && !ai.allowed ? 'allowAi' : way });
  const language = i18n.language.startsWith('sr') ? 'SR' : 'EN';

  const allowAi = () => {
    ai.allow();
    setSheet({ kind: 'describe' });
  };
  const describedLogged = (loggedAs: MealType) => {
    onMealTextChange('');
    onDescribedLogged(loggedAs);
  };

  switch (sheet.kind) {
    case 'allowAi':
      return <AiConsentSheet onAllow={allowAi} onNotNow={() => setSheet({ kind: 'search' })} onClose={onClose} />;
    case 'describe':
      return (
        <Sheet title={t('aiFood.describe')} onClose={onClose}>
          <DescribeMeal
            text={mealText}
            onTextChange={onMealTextChange}
            draftFrom={(text) => api.draftMealFromText({ text, mealType, date: day.date, language })}
            onDraft={(draft) => setSheet({ kind: 'draft', draft })}
          />
        </Sheet>
      );
    case 'draft':
      return (
        <MealDraftSheet
          draft={sheet.draft}
          today={day.today}
          slots={day.slots}
          allergies={day.filters.allergies}
          search={api.searchFoods}
          confirm={(confirmed) => api.confirmMealDraft({ ...confirmed, text: mealText.trim(), language })}
          onConfirmed={describedLogged}
          saveAsMyMeal={api.addMyMeal}
          onClose={onClose}
        />
      );
    case 'search':
      return (
        <FoodSearchSheet
          search={api.searchFoods}
          canEat={canEat(day.date, day.today)}
          initialFood={props.scannedFood}
          meal={props.mealChoice}
          problem={props.problem}
          onAdd={(food, grams, eaten) => onAdd({ kind: 'FOOD', refId: food.id, amount: grams, eaten })}
          onClose={onClose}
        />
      );
  }
}
