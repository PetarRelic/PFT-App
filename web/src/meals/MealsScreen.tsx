import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EntryChange, EntryRequest, Food, FoodEntry, MealDay, MealSuggestions, MealType, SuggestedMeal } from '../api/mealTypes';
import { DinnerTab } from '../dinner/DinnerTab';
import { useBack } from '../navigation/useBack';
import { foodOf } from '../scan/myFoodText';
import { ScanScreen } from '../scan/ScanScreen';
import type { ScanTools } from '../scan/scanTools';
import { SavedIcon } from '../shell/icons';
import { TabHeader } from '../shell/TabHeader';
import { addDays } from '../progress/progressText';
import { dayLabel } from '../workout/gymText';
import { EntryList } from './EntryList';
import { FilterLine } from './FilterLine';
import { FoodLogger, type FoodWay } from './FoodLogger';
import { KcalCard } from './KcalCard';
import { LogFoodCard } from './LogFoodCard';
import type { MealsApi } from './mealsApi';
import { canEat, canGoBack, canGoForward, firstOpenSlot } from './mealsText';
import { MealSheet } from './MealSheet';
import { SavedPage } from './SavedPage';
import { SuggestionList } from './SuggestionList';
import { useMealDay } from './useMealDay';

type View = 'day' | 'saved' | 'scan';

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
  /** Changes when something was logged with the Log button. */
  dataVersion?: number;
}

/** UI-6, UI-7, UI-14, ORG-3: one day of meals with Log food on top and its suggestions, and the Saved page (ORG-10). */
export function MealsScreen({ api, today, initialSlot, scanTools, account, canDescribeMeals = false, dataVersion }: MealsScreenProps) {
  const { t } = useTranslation();
  const [date, setDate] = useState(today);
  const [view, setView] = useState<View>('day');
  const [scannedFood, setScannedFood] = useState<Food>();
  const [mealText, setMealText] = useState('');
  const { day, failed, reload } = useMealDay(api.getMealDay, date, dataVersion);
  useBack(() => setView('day'), view === 'scan');

  if (view === 'saved') {
    return <SavedPage api={api} day={day} scanTools={scanTools} onBack={() => setView('day')} />;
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
        {view === 'day' && (
          <TabHeader id="meals-title" title={t('nav.food')}>
            <button type="button" onClick={() => setView('saved')} className="flex min-h-12 items-center gap-2 rounded-pill border border-line bg-surface px-4 text-sm font-semibold">
              <SavedIcon />
              {t('meals.saved.title')}
            </button>
          </TabHeader>
        )}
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
  const [openMeal, setOpenMeal] = useState<SuggestedMeal>();
  const [logging, setLogging] = useState<FoodWay>();
  const [suggestions, setSuggestions] = useState<MealSuggestions>();
  const [problem, setProblem] = useState(false);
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

  const closeSheets = () => {
    setOpenMeal(undefined);
    setLogging(undefined);
    onScannedFoodDone();
  };
  const add = (request: Omit<EntryRequest, 'mealType'>) => {
    closeSheets();
    void act(() => api.addFoodEntry(day.date, { ...request, mealType }));
  };
  const change = (entry: FoodEntry, update: EntryChange) => void act(() => api.changeFoodEntry(entry.id, update));
  const remove = (entry: FoodEntry) => void act(() => api.deleteFoodEntry(entry.id));
  const describedLogged = (loggedAs: MealType) => {
    setChosen(loggedAs);
    onChanged();
  };
  const suggestionList = (shownIds?: string[]) =>
    suggestions?.mealType === mealType && (
      <SuggestionList
        suggestions={suggestions}
        mealType={mealType}
        lowCarb={day.target.lowCarb}
        shownIds={shownIds}
        onOpen={setOpenMeal}
        onAdd={(meal) => add({ kind: meal.origin, refId: meal.id, amount: 1 })}
      />
    );
  const kindName = t(`meals.dayKind.${day.dayKind}`);

  return (
    <>
      <LogFoodCard
        mealType={mealType}
        onDescribe={canDescribeMeals ? () => setLogging('describe') : undefined}
        onScan={onScan}
        onSearch={() => setLogging('search')}
      />
      <span className="px-1.5 text-sm text-muted">{day.filledFromTemplate ? t('meals.template.filled', { kind: kindName.toLocaleLowerCase(i18n.language) }) : kindName}</span>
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
      {openMeal && (
        <MealSheet
          meal={openMeal}
          canEat={eatable}
          api={api}
          onAdd={(servings, eaten) => add({ kind: openMeal.origin, refId: openMeal.id, amount: servings, eaten })}
          onClose={closeSheets}
        />
      )}
      {(logging || scannedFood) && (
        <FoodLogger
          key={scannedFood?.id ?? logging}
          api={api}
          way={scannedFood ? 'search' : (logging ?? 'search')}
          day={day}
          mealType={mealType}
          account={account}
          mealText={mealText}
          onMealTextChange={onMealTextChange}
          scannedFood={scannedFood}
          onAdd={add}
          onDescribedLogged={describedLogged}
          onClose={closeSheets}
        />
      )}
    </>
  );
}
