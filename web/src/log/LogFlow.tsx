import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EntryRequest, Food, MealDay, MealType } from '../api/mealTypes';
import { FoodLogger } from '../meals/FoodLogger';
import { MealSelect } from '../meals/MealSelect';
import { firstOpenSlot } from '../meals/mealsText';
import { Sheet } from '../meals/Sheet';
import { LogForm } from '../progress/LogForm';
import { foodOf } from '../scan/myFoodText';
import { ScanScreen } from '../scan/ScanScreen';
import type { ScanTools } from '../scan/scanTools';
import { useLoaded, type Loaded } from '../today/useLoaded';
import { LogMenu } from './LogMenu';
import { isShortForm, SHORT_FORM_NAMES, type LogApi, type LogStep } from './logSteps';
import { ShortLogForm } from './ShortLogForm';

interface LogFlowProps {
  api: LogApi;
  today: string;
  /** ORG-3c: whose Allow for the AI counts on this phone. */
  account: string;
  canDescribeMeals: boolean;
  /** ORG-7g. */
  offline?: boolean;
  step: LogStep;
  onStep: (step: LogStep) => void;
  /** AIL-2: what I wrote stays when the sheet closes, until it is logged. */
  mealText: string;
  onMealTextChange: (text: string) => void;
  onOwnWorkout: () => void;
  /** Something was saved, so the tab below is out of date. */
  onSaved: () => void;
  onClose: () => void;
  /** The phone's camera and readers; tests pass fakes. */
  scanTools?: ScanTools;
}

/** Offline nothing is asked for, so the rows say why they can't be used. */
const never = () => new Promise<never>(() => undefined);

/** ORG-7c to ORG-7g: what the Log button opens, from the menu to the saved value. It always logs for today first. */
export function LogFlow({ api, today, offline = false, step, onStep, onSaved, onClose, ...props }: LogFlowProps) {
  const { t } = useTranslation();
  const { state: progress } = useLoaded(() => (offline ? never() : api.getProgress('FOUR_WEEKS')), [api, offline]);
  const { state: day } = useLoaded(() => (offline ? never() : api.getMealDay(today)), [api, today, offline]);
  const [scannedFood, setScannedFood] = useState<Food>();
  const savedAndDone = () => {
    onSaved();
    onClose();
  };

  if (step === 'menu') {
    return (
      <LogMenu
        progress={progress.status === 'ready' ? progress.value : undefined}
        canDescribeMeals={props.canDescribeMeals}
        offline={offline}
        onPick={onStep}
        onOwnWorkout={props.onOwnWorkout}
        onClose={onClose}
      />
    );
  }
  if (step === 'scan') {
    return (
      <ScanScreen
        api={api}
        tools={props.scanTools}
        onBack={onClose}
        onFound={(food) => {
          setScannedFood(foodOf(food));
          onStep('search');
        }}
      />
    );
  }
  // Each step is its own sheet (key), so focus moves into it (A11Y-4).
  if (isShortForm(step)) {
    return (
      <Sheet key={step} title={t(SHORT_FORM_NAMES[step])} onClose={onClose}>
        {progress.status === 'ready' ? (
          <ShortLogForm form={step} progress={progress.value} change={api.changeDayLog} onSaved={savedAndDone} onAnotherDay={() => onStep('anotherDay')} />
        ) : (
          <Waiting loaded={progress} />
        )}
      </Sheet>
    );
  }
  if (step === 'anotherDay') {
    return (
      <Sheet key={step} title={t('progress.form.title')} onClose={onClose}>
        {progress.status === 'ready' ? (
          <LogForm
            today={progress.value.today}
            days={progress.value.days}
            latestWeightKg={progress.value.latestWeightKg}
            save={api.saveDayLog}
            remove={api.deleteDayLog}
            onDone={savedAndDone}
            onCancel={onClose}
          />
        ) : (
          <Waiting loaded={progress} />
        )}
      </Sheet>
    );
  }
  if (day.status !== 'ready') {
    return (
      <Sheet title={t('meals.log.title')} onClose={onClose}>
        <Waiting loaded={day} />
      </Sheet>
    );
  }
  return (
    <TodaysFood
      api={api}
      way={step}
      day={day.value}
      account={props.account}
      mealText={props.mealText}
      onMealTextChange={props.onMealTextChange}
      scannedFood={scannedFood}
      onSaved={onSaved}
      onClose={onClose}
    />
  );
}

interface TodaysFoodProps extends Pick<LogFlowProps, 'api' | 'account' | 'mealText' | 'onMealTextChange' | 'onSaved' | 'onClose'> {
  way: 'describe' | 'search';
  day: MealDay;
  scannedFood?: Food;
}

/** ORG-7d: a food for today, for the first meal that is still empty until I choose another. */
function TodaysFood({ api, day, onSaved, onClose, ...props }: TodaysFoodProps) {
  const { t } = useTranslation();
  const [mealType, setMealType] = useState<MealType>(() => firstOpenSlot(day.slots, day.entries.map((entry) => entry.mealType)));
  const [failed, setFailed] = useState(false);

  async function add(request: Omit<EntryRequest, 'mealType'>) {
    setFailed(false);
    try {
      await api.addFoodEntry(day.date, { ...request, mealType });
      onSaved();
      onClose();
    } catch {
      setFailed(true);
    }
  }

  return (
    <FoodLogger
      {...props}
      api={api}
      day={day}
      mealType={mealType}
      mealChoice={<MealSelect slots={day.slots} value={mealType} onChange={setMealType} />}
      problem={failed ? t('common.unknownError') : undefined}
      onAdd={(request) => void add(request)}
      onDescribedLogged={onSaved}
      onClose={onClose}
    />
  );
}

function Waiting({ loaded }: { loaded: Loaded<unknown> }) {
  const { t } = useTranslation();
  return loaded.status === 'failed' ? (
    <p role="alert" className="text-sm font-semibold text-link">
      {t('common.unknownError')}
    </p>
  ) : (
    <p role="status" className="text-muted">
      {t('common.loading')}
    </p>
  );
}
