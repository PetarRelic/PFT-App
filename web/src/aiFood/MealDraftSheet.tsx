import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AiDraft, AiDraftConfirmation } from '../api/aiFoodLogTypes';
import type { Food, FoodEntry, MealType, MyMealRequest } from '../api/mealTypes';
import type { Allergen } from '../api/types';
import { FoodPicker } from '../meals/FoodPicker';
import { MacroLine } from '../meals/MacroLine';
import { DAYS_AROUND_TODAY } from '../meals/mealsText';
import { Sheet } from '../meals/Sheet';
import { addDays } from '../progress/progressText';
import { Button } from '../ui/Button';
import { aiFoodProblemOf, type AiFoodProblem } from './aiFoodProblem';
import { CouldNotWorkOut } from './CouldNotWorkOut';
import { DraftRowCard } from './DraftRowCard';
import { LoggedMeal } from './LoggedMeal';
import { canConfirm, confirmedRows, draftRows, foodRow, totalOf, type DraftRow } from './mealDraft';
import { ProblemText } from './ProblemText';

interface MealDraftSheetProps {
  draft: AiDraft;
  today: string;
  slots: MealType[];
  allergies: Allergen[];
  search: (query: string) => Promise<Food[]>;
  confirm: (confirmed: Pick<AiDraftConfirmation, 'mealType' | 'date' | 'rows'>) => Promise<FoodEntry[]>;
  onConfirmed: (mealType: MealType) => void;
  saveAsMyMeal: (meal: MyMealRequest) => Promise<unknown>;
  onClose: () => void;
}

/** AIL-1 to AIL-5, AIL-10: the draft to check and edit. Nothing is logged before Confirm. */
export function MealDraftSheet({ draft, today, slots, allergies, search, confirm, onConfirmed, saveAsMyMeal, onClose }: MealDraftSheetProps) {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState(() => draftRows(draft, i18n.language));
  const [nextKey, setNextKey] = useState(draft.rows.length);
  const [mealType, setMealType] = useState(draft.mealType);
  const [date, setDate] = useState(draft.date);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AiFoodProblem>();
  const [logged, setLogged] = useState<FoodEntry[]>();

  const change = (changed: DraftRow) => setRows(rows.map((row) => (row.key === changed.key ? changed : row)));
  const remove = (key: number) => setRows(rows.filter((row) => row.key !== key));
  const add = (food: Food) => {
    setRows([...rows, foodRow(nextKey, food, i18n.language)]);
    setNextKey(nextKey + 1);
  };

  async function submit() {
    setBusy(true);
    setProblem(undefined);
    try {
      setLogged(await confirm({ mealType, date, rows: confirmedRows(rows) }));
      onConfirmed(mealType);
    } catch (error) {
      setProblem(aiFoodProblemOf(error));
    } finally {
      setBusy(false);
    }
  }

  if (logged) {
    return (
      <Sheet title={t('aiFood.check')} onClose={onClose}>
        <LoggedMeal entries={logged} mealType={mealType} saveAsMyMeal={saveAsMyMeal} onDone={onClose} />
      </Sheet>
    );
  }
  return (
    <Sheet title={t('aiFood.check')} onClose={onClose}>
      <div className="grid grid-cols-2 gap-2.5">
        <MealSelect slots={slots} value={mealType} onChange={setMealType} />
        <DayInput today={today} value={date} onChange={setDate} />
      </div>
      <CouldNotWorkOut names={draft.couldNotWorkOut} />
      <ul aria-label={t('aiFood.rows')} className="flex flex-col gap-2">
        {rows.map((row) => (
          <DraftRowCard key={row.key} row={row} allergies={allergies} search={search} onChange={change} onRemove={() => remove(row.key)} />
        ))}
      </ul>
      <FoodPicker label={t('meals.my.addFood')} search={search} onPick={add} />
      <section aria-label={t('aiFood.total')} className="flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-3">
        <span className="text-[15px] font-semibold">{t('aiFood.total')}</span>
        <MacroLine nutrients={totalOf(rows)} />
      </section>
      <ProblemText problem={problem} />
      <Button disabled={busy || date === '' || !canConfirm(rows)} onClick={() => void submit()}>
        {t('aiFood.confirm')}
      </Button>
    </Sheet>
  );
}

const CONTROL = 'min-h-12 w-full min-w-0 rounded-control border border-line bg-surface px-3 text-base font-semibold';

function MealSelect({ slots, value, onChange }: { slots: MealType[]; value: MealType; onChange: (mealType: MealType) => void }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {t('aiFood.meal')}
      </label>
      <div className="relative">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value as MealType)} className={`${CONTROL} appearance-none pr-9`}>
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

/** Replaces the arrow that a select loses with its native look (A11Y-6: that look is only 28 px high on an iPhone). */
function SelectArrow() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** DAY-3: 7 days back to 7 days ahead. */
function DayInput({ today, value, onChange }: { today: string; value: string; onChange: (date: string) => void }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {t('aiFood.day')}
      </label>
      <input
        id={id}
        type="date"
        min={addDays(today, -DAYS_AROUND_TODAY)}
        max={addDays(today, DAYS_AROUND_TODAY)}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={CONTROL}
      />
    </div>
  );
}
