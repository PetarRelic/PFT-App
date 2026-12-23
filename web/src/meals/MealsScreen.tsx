import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAiConsent } from '../aiFood/aiConsent';
import { AiConsentSheet } from '../aiFood/AiConsentSheet';
import { DescribeMeal } from '../aiFood/DescribeMeal';
import { MealDraftSheet } from '../aiFood/MealDraftSheet';
import type { AiDraft } from '../api/aiFoodLogTypes';
import type { EntryChange, EntryRequest, Food, FoodEntry, MealDay, MealSuggestions, MealType, SuggestedMeal } from '../api/mealTypes';
import { DinnerTab } from '../dinner/DinnerTab';
import { useBack } from '../navigation/useBack';
import { MyFoodsPanel } from '../scan/MyFoodsPanel';
import { foodOf } from '../scan/myFoodText';
import { ScanScreen } from '../scan/ScanScreen';
import type { ScanTools } from '../scan/scanTools';
import { addDays } from '../progress/progressText';
import { dayLabel } from '../workout/gymText';
import { EntryList } from './EntryList';
import { FilterLine } from './FilterLine';
import { FoodSearchSheet } from './FoodSearchSheet';
import { KcalCard } from './KcalCard';
import { LogFoodCard } from './LogFoodCard';
import type { MealsApi } from './mealsApi';
import { canEat, canGoBack, canGoForward, firstOpenSlot } from './mealsText';
import { MealSheet } from './MealSheet';
import { MyMealsPanel } from './MyMealsPanel';
import { Sheet } from './Sheet';
import { SuggestionList } from './SuggestionList';
import { useMealDay } from './useMealDay';

type OpenSheet = { kind: 'meal'; meal: SuggestedMeal } | { kind: 'food' } | { kind: 'allowAi' } | { kind: 'describe' } | { kind: 'draft'; draft: AiDraft };
type View = 'day' | 'myMeals' | 'myFoods' | 'scan';

interface MealsScreenProps {
  api: MealsApi;
  today: string;
  /** HOME-01e: the slot picked on Today. */
  initialSlot?: MealType;
  /** The phone's camera and readers; tests pass fakes. */
  scanTools?: ScanTools;
  /** ORG-3c: whose Allow for the AI counts on this phone. */
  account: string;
  /** AIL-7: the account has AI food logging. */
  canDescribeMeals?: boolean;
}

/** UI-6 to UI-8, UI-14, ORG-3: one day of meals with Log food on top, its suggestions, my meals and templates, and my foods. */
export function MealsScreen({ api, today, initialSlot, scanTools, account, canDescribeMeals = false }: MealsScreenProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(today);
  const [view, setView] = useState<View>('day');
  const [scannedFood, setScannedFood] = useState<Food>();
  const [mealText, setMealText] = useState('');
  const { day, failed, reload } = useMealDay(api.getMealDay, date);
  useBack(() => setView('day'), view !== 'day');

  if (view === 'myMeals') {
    return <MyMealsPanel api={api} onBack={() => setView('day')} />;
  }
  if (view === 'myFoods') {
    return <MyFoodsPanel api={api} scanTools={scanTools} onBack={() => setView('day')} />;
  }
  return (
    <>
      {view === 'scan' && (
        <ScanScreen
          api={api}
          tools={scanTools}
          onBack={() => setView('day')}
          onFound={(food) => {
            setScannedFood(foodOf(food));
            setView('day');
          }}
        />
      )}
      {/* UI-14: the day stays as it was while scanning, so I come back to the same meal type. */}
      <section hidden={view === 'scan'} className="flex flex-col gap-4" aria-labelledby="meals-title">
        <div className="flex items-center justify-between gap-3">
          <h1 id="meals-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
            {t('nav.meals')}
          </h1>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => setView('myFoods')} className="min-h-12 rounded-pill border border-line bg-surface px-4 text-[13px] font-semibold">
              {t('meals.myFoods')}
            </button>
            <button type="button" onClick={() => setView('myMeals')} className="min-h-12 rounded-pill border border-line bg-surface px-4 text-[13px] font-semibold">
              {t('meals.manage')}
            </button>
          </div>
        </div>
        <DayPicker date={date} today={day?.today ?? today} onChange={setDate} />
        {!day && !failed && <p className="text-muted">{t('common.loading')}</p>}
        {failed && <p className="text-sm text-link">{t('common.unknownError')}</p>}
        {day && (
          <MealDayView
            key={day.date}
            day={day}
            api={api}
            onChanged={reload}
            initialSlot={date === today ? initialSlot : undefined}
            onScan={() => setView('scan')}
            scannedFood={scannedFood}
            onScannedFoodDone={() => setScannedFood(undefined)}
            account={account}
            canDescribeMeals={canDescribeMeals}
            mealText={mealText}
            onMealTextChange={setMealText}
          />
        )}
      </section>
    </>
  );
}

function DayPicker({ date, today, onChange }: { date: string; today: string; onChange: (date: string) => void }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label={t('meals.day.previous')} disabled={!canGoBack(date, today)} onClick={() => onChange(addDays(date, -1))} className="min-h-12 min-w-12 rounded-pill bg-surface-2 font-bold disabled:opacity-40">
        ‹
      </button>
      <span className="text-center text-sm font-semibold tracking-wider text-link uppercase">{date === today ? t('meals.day.today') : dayLabel(date, i18n.language)}</span>
      <button type="button" aria-label={t('meals.day.next')} disabled={!canGoForward(date, today)} onClick={() => onChange(addDays(date, 1))} className="min-h-12 min-w-12 rounded-pill bg-surface-2 font-bold disabled:opacity-40">
        ›
      </button>
    </div>
  );
}

interface MealDayViewProps {
  day: MealDay;
  api: MealsApi;
  onChanged: () => void;
  initialSlot?: MealType;
  onScan: () => void;
  /** UI-14: a food just scanned, shown chosen in the food sheet. */
  scannedFood?: Food;
  onScannedFoodDone: () => void;
  account: string;
  canDescribeMeals: boolean;
  /** AIL-2: what I wrote stays when the sheet closes, until it is logged. */
  mealText: string;
  onMealTextChange: (text: string) => void;
}

function MealDayView({
  day,
  api,
  onChanged,
  initialSlot,
  onScan,
  scannedFood,
  onScannedFoodDone,
  account,
  canDescribeMeals,
  mealText,
  onMealTextChange,
}: MealDayViewProps) {
  const { t, i18n } = useTranslation();
  const [chosen, setChosen] = useState<MealType | undefined>(initialSlot);
  const [sheet, setSheet] = useState<OpenSheet>();
  const [suggestions, setSuggestions] = useState<MealSuggestions>();
  const [problem, setProblem] = useState(false);
  const [templateSaved, setTemplateSaved] = useState(false);
  const ai = useAiConsent(account);
  const mealType = chosen ?? firstOpenSlot(day.slots, day.entries.map((entry) => entry.mealType));
  const eatable = canEat(day.date, day.today);

  useEffect(() => {
    let active = true;
    void api
      .getMealSuggestions(day.date, mealType)
      .then((result) => active && setSuggestions(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api, day, mealType]);

  async function act(action: () => Promise<unknown>) {
    try {
      await action();
      setProblem(false);
    } catch {
      setProblem(true);
    }
    onChanged();
  }

  const closeSheet = () => {
    setSheet(undefined);
    onScannedFoodDone();
  };
  const add = (request: Omit<EntryRequest, 'mealType'>) => {
    closeSheet();
    void act(() => api.addFoodEntry(day.date, { ...request, mealType }));
  };
  const change = (entry: FoodEntry, update: EntryChange) => void act(() => api.changeFoodEntry(entry.id, update));
  const remove = (entry: FoodEntry) => void act(() => api.deleteFoodEntry(entry.id));
  const saveTemplate = () =>
    void act(async () => {
      await api.saveMealTemplate(day.dayKind, day.date);
      setTemplateSaved(true);
    });
  const language = i18n.language.startsWith('sr') ? 'SR' : 'EN';
  const draftConfirmed = (loggedAs: MealType) => {
    onMealTextChange('');
    setChosen(loggedAs);
    onChanged();
  };
  const allowAi = () => {
    ai.allow();
    setSheet({ kind: 'describe' });
  };
  const suggestionList = (shownIds?: string[]) =>
    suggestions?.mealType === mealType && (
      <SuggestionList
        suggestions={suggestions}
        mealType={mealType}
        lowCarb={day.target.lowCarb}
        shownIds={shownIds}
        onOpen={(meal) => setSheet({ kind: 'meal', meal })}
        onAdd={(meal) => add({ kind: meal.origin, refId: meal.id, amount: 1 })}
      />
    );
  const kindName = t(`meals.dayKind.${day.dayKind}`);

  return (
    <>
      <LogFoodCard
        mealType={mealType}
        onDescribe={canDescribeMeals ? () => setSheet({ kind: ai.allowed ? 'describe' : 'allowAi' }) : undefined}
        onScan={onScan}
        onSearch={() => setSheet({ kind: 'food' })}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-muted">{day.filledFromTemplate ? t('meals.template.filled', { kind: kindName.toLocaleLowerCase(i18n.language) }) : kindName}</span>
        <button type="button" disabled={day.entries.length === 0} onClick={saveTemplate} className="min-h-12 rounded-pill border border-line bg-surface px-4 text-[13px] font-semibold disabled:opacity-40">
          {t('meals.template.save', { kind: kindName.toLocaleLowerCase(i18n.language) })}
        </button>
      </div>
      {templateSaved && <p className="text-sm font-semibold text-good">{t('meals.template.saved', { kind: kindName.toLocaleLowerCase(i18n.language) })}</p>}
      <KcalCard day={day} />
      <div role="tablist" aria-label={t('meals.typeTabs')} className="grid gap-1.5 rounded-pill bg-surface-2 p-1" style={{ gridTemplateColumns: `repeat(${day.slots.length}, minmax(0, 1fr))` }}>
        {day.slots.map((slot) => (
          <button
            key={slot}
            type="button"
            role="tab"
            aria-selected={slot === mealType}
            onClick={() => setChosen(slot)}
            className="min-h-12 rounded-pill text-sm font-semibold text-muted aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
          >
            {t(`meals.types.${slot}`)}
          </button>
        ))}
      </div>
      <FilterLine filters={day.filters} />
      {problem && <p className="text-sm font-semibold text-link">{t('meals.problem')}</p>}
      <EntryList entries={day.entries.filter((entry) => entry.mealType === mealType)} canEat={eatable} onChange={change} onRemove={remove} />
      {mealType === 'DINNER' ? <DinnerTab api={api} day={day} onAdded={onChanged} others={suggestionList} /> : suggestionList()}
      {sheet?.kind === 'meal' && (
        <MealSheet
          meal={sheet.meal}
          canEat={eatable}
          api={api}
          onAdd={(servings, eaten) => add({ kind: sheet.meal.origin, refId: sheet.meal.id, amount: servings, eaten })}
          onClose={() => setSheet(undefined)}
        />
      )}
      {sheet?.kind === 'allowAi' && <AiConsentSheet onAllow={allowAi} onNotNow={() => setSheet({ kind: 'food' })} onClose={closeSheet} />}
      {sheet?.kind === 'describe' && (
        <Sheet title={t('aiFood.describe')} onClose={closeSheet}>
          <DescribeMeal
            text={mealText}
            onTextChange={onMealTextChange}
            draftFrom={(text) => api.draftMealFromText({ text, mealType, date: day.date, language })}
            onDraft={(draft) => setSheet({ kind: 'draft', draft })}
          />
        </Sheet>
      )}
      {sheet?.kind === 'draft' && (
        <MealDraftSheet
          draft={sheet.draft}
          today={day.today}
          slots={day.slots}
          allergies={day.filters.allergies}
          search={api.searchFoods}
          confirm={(confirmed) => api.confirmMealDraft({ ...confirmed, text: mealText.trim(), language })}
          onConfirmed={draftConfirmed}
          saveAsMyMeal={api.addMyMeal}
          onClose={closeSheet}
        />
      )}
      {(sheet?.kind === 'food' || scannedFood) && (
        <FoodSearchSheet
          key={scannedFood?.id ?? 'search'}
          search={api.searchFoods}
          canEat={eatable}
          initialFood={scannedFood}
          onAdd={(food, grams, eaten) => add({ kind: 'FOOD', refId: food.id, amount: grams, eaten })}
          onClose={closeSheet}
        />
      )}
    </>
  );
}
