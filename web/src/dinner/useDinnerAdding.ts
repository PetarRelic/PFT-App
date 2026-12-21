import { useState } from 'react';
import type { EntryRequest, SuggestedDinner, TopUp } from '../api/mealTypes';
import type { DinnerApi } from './dinnerApi';

type DinnerEntry = Omit<EntryRequest, 'mealType'>;

/** DIN-9: a dinner at its portion, with the top-up shown as a second entry in grams. */
export function dinnerEntries(dinner: SuggestedDinner, topUp?: TopUp): DinnerEntry[] {
  const main: DinnerEntry = { kind: dinner.kind, refId: dinner.id, amount: dinner.servings };
  return topUp ? [main, topUpEntry(topUp)] : [main];
}

/** DIN-7: a top-up food alone, in grams. */
export function topUpEntry(topUp: TopUp): DinnerEntry {
  return { kind: 'FOOD', refId: topUp.foodId, amount: topUp.grams };
}

/** DIN-9: plans the entries in the dinner slot, one after the other, and remembers which option was added. */
export function useDinnerAdding(api: DinnerApi, date: string, onAdded: () => void) {
  const [addedKey, setAddedKey] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function add(key: string, entries: DinnerEntry[]) {
    setBusy(true);
    try {
      for (const entry of entries) {
        await api.addFoodEntry(date, { mealType: 'DINNER', ...entry });
      }
      setAddedKey(key);
      setFailed(false);
      onAdded();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return { addedKey, failed, busy, add: (key: string, entries: DinnerEntry[]) => void add(key, entries) };
}

export type DinnerAdding = ReturnType<typeof useDinnerAdding>;
