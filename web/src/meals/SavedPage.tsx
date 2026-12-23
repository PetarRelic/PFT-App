import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MealDay } from '../api/mealTypes';
import { MyFoodsPanel } from '../scan/MyFoodsPanel';
import type { ScanTools } from '../scan/scanTools';
import { SubPage } from '../ui/SubPage';
import { DayTemplatesPanel } from './DayTemplatesPanel';
import type { MealsApi } from './mealsApi';
import { MyMealsPanel } from './MyMealsPanel';

type SavedTab = 'foods' | 'meals' | 'templates';
const TABS: { tab: SavedTab; name: string }[] = [
  { tab: 'foods', name: 'myFoods.title' },
  { tab: 'meals', name: 'meals.my.title' },
  { tab: 'templates', name: 'meals.template.title' },
];

interface SavedPageProps {
  api: MealsApi;
  /** ORG-10b: the day that was open in Food. */
  day?: MealDay;
  scanTools?: ScanTools;
  onBack: () => void;
}

/** ORG-10a: my foods, my meals and the day templates on one page. A form or the scanner opened here covers its top. */
export function SavedPage({ api, day, scanTools, onBack }: SavedPageProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<SavedTab>('foods');
  const [covered, setCovered] = useState(false);
  return (
    <SubPage title={t('meals.saved.title')} onBack={onBack} headerHidden={covered}>
      <div role="tablist" aria-label={t('meals.saved.title')} hidden={covered} className={covered ? undefined : 'grid grid-cols-3 gap-1 rounded-pill bg-surface-2 p-1'}>
        {TABS.map((option) => (
          <button
            key={option.tab}
            type="button"
            role="tab"
            aria-selected={option.tab === tab}
            onClick={() => setTab(option.tab)}
            className="min-h-12 rounded-pill px-1 text-[13px] leading-tight font-semibold text-muted aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-sm"
          >
            {t(option.name)}
          </button>
        ))}
      </div>
      {tab === 'foods' && <MyFoodsPanel api={api} scanTools={scanTools} onCover={setCovered} />}
      {tab === 'meals' && <MyMealsPanel api={api} onCover={setCovered} />}
      {tab === 'templates' && <DayTemplatesPanel api={api} day={day} />}
    </SubPage>
  );
}
