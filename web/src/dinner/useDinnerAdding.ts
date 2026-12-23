import { useState } from 'react';
import type { DinnerSuggestion, EntryRequest, SuggestedDinner, TopUp } from '../api/mealTypes';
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

/**
 * DIN-9: plans the entries in the dinner slot, one after the other. It stays busy until the day is loaded again with
 * a new suggestion, so a second tap can't plan the dinner twice.
 */
export function useDinnerAdding(api: DinnerApi, date: string, suggestion: DinnerSuggestion, onAdded: () => void) {
  const [saving, setSaving] = useState(false);
  const [addedFrom, setAddedFrom] = useState<DinnerSuggestion>();
  const [failed, setFailed] = useState(false);

  async function add(entries: DinnerEntry[]) {
    setSaving(true);
    try {
      for (const entry of entries) {
        await api.addFoodEntry(date, { mealType: 'DINNER', ...entry });
      }
      setAddedFrom(suggestion);
      setFailed(false);
      onAdded();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return { failed, busy: saving || addedFrom === suggestion, add: (entries: DinnerEntry[]) => void add(entries) };
}

export type DinnerAdding = ReturnType<typeof useDinnerAdding>;
