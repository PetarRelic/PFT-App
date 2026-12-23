import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import { ApiError } from '../api/ApiError';
import type { MyFood } from '../api/scanTypes';
import { useBack } from '../navigation/useBack';
import { Button } from '../ui/Button';
import { Tag } from '../ui/Tag';
import { formatNumber } from '../ui/numbers';
import { MyFoodForm } from './MyFoodForm';
import { draftFor } from './myFoodForm';
import { draftFromMyFood } from './myFoodText';
import { ScanScreen } from './ScanScreen';
import type { ScanTools } from './scanTools';

export type MyFoodsApi = Pick<PftApi, 'listMyFoods' | 'addMyFood' | 'changeMyFood' | 'deleteMyFood' | 'lookUpBarcode' | 'parseLabel'>;

type View = { kind: 'list' } | { kind: 'scan' } | { kind: 'add' } | { kind: 'edit'; food: MyFood };

interface MyFoodsPanelProps {
  api: MyFoodsApi;
  /** ORG-10a: whether a form or the scanner takes the whole page. */
  onCover?: (covered: boolean) => void;
  scanTools?: ScanTools;
}

/** UFD-7, UI-15: my foods, with Scan, Add by hand, edit and delete. */
export function MyFoodsPanel({ api, onCover, scanTools }: MyFoodsPanelProps) {
  const { t, i18n } = useTranslation();
  const [view, showView] = useState<View>({ kind: 'list' });
  const [foods, setFoods] = useState<MyFood[]>();
  const [version, setVersion] = useState(0);
  const setView = useCallback(
    (next: View) => {
      showView(next);
      onCover?.(next.kind !== 'list');
    },
    [onCover],
  );
  const backToList = useCallback(() => {
    setView({ kind: 'list' });
    setVersion((current) => current + 1);
  }, [setView]);

  useBack(() => setView({ kind: 'list' }), view.kind !== 'list');

  useEffect(() => {
    let active = true;
    void api
      .listMyFoods()
      .then((list) => active && setFoods(list))
      .catch(() => active && setFoods([]));
    return () => {
      active = false;
    };
  }, [api, version]);

  if (view.kind === 'scan') {
    return <ScanScreen api={api} tools={scanTools} onBack={() => setView({ kind: 'list' })} onFound={(food, how) => (how === 'mine' ? setView({ kind: 'edit', food }) : backToList())} />;
  }
  if (view.kind === 'add' || view.kind === 'edit') {
    const editing = view.kind === 'edit' ? view.food : undefined;
    return (
      <section className="flex flex-col gap-4" aria-labelledby="my-food-title">
        <Header id="my-food-title" title={t(editing ? 'myFoods.editTitle' : 'myFoods.addTitle')} backLabel={t('common.cancel')} onBack={() => setView({ kind: 'list' })} />
        <MyFoodForm
          initial={editing ? draftFromMyFood(editing, i18n.language) : draftFor({}, i18n.language, 'MANUAL')}
          save={(request) => (editing ? api.changeMyFood(editing.id, request) : api.addMyFood(request))}
          onSaved={backToList}
        />
      </section>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2.5">
        <Button onClick={() => setView({ kind: 'scan' })}>{t('myFoods.scan')}</Button>
        <Button variant="secondary" onClick={() => setView({ kind: 'add' })}>
          {t('myFoods.add')}
        </Button>
      </div>
      {!foods && <p className="text-muted">{t('common.loading')}</p>}
      {foods?.length === 0 && <p className="text-sm text-muted">{t('myFoods.empty')}</p>}
      {foods && foods.length > 0 && (
        <ul aria-label={t('myFoods.title')} className="flex flex-col gap-2">
          {foods.map((food) => (
            <MyFoodRow key={food.id} food={food} language={i18n.language} onEdit={() => setView({ kind: 'edit', food })} remove={() => api.deleteMyFood(food.id)} onRemoved={backToList} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Header({ id, title, backLabel, onBack }: { id: string; title: string; backLabel: string; onBack: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 id={id} className="font-display text-3xl leading-tight font-bold tracking-tight">
        {title}
      </h1>
      <button type="button" onClick={onBack} className="min-h-12 shrink-0 rounded-pill border border-line bg-surface px-4 text-[13px] font-semibold">
        {backLabel}
      </button>
    </div>
  );
}

interface MyFoodRowProps {
  food: MyFood;
  language: string;
  onEdit: () => void;
  remove: () => Promise<void>;
  onRemoved: () => void;
}

/** UFD-7, UFD-4a: one food with edit and a delete that asks first. */
function MyFoodRow({ food, language, onEdit, remove, onRemoved }: MyFoodRowProps) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState<string>();
  const facts = [
    t('myFoods.per100g', { kcal: formatNumber(food.per100g.kcal, language, 0) }),
    ...(food.servingG !== undefined ? [t('myFoods.serving', { grams: formatNumber(food.servingG, language) })] : []),
  ].join(' · ');

  async function confirmDelete() {
    try {
      await remove();
      onRemoved();
    } catch (error) {
      setConfirming(false);
      setProblem(error instanceof ApiError && error.code === 'MY_FOOD_IN_USE' ? t('myFoods.inUse', { meals: error.detail }) : t('myFoods.failed'));
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-card bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[15px] font-semibold">{food.name}</span>
          {food.source === 'AI_ESTIMATE' && (
            <span className="self-start">
              <Tag>{t('aiFood.aiEstimate')}</Tag>
            </span>
          )}
          <span className="text-xs text-muted">{facts}</span>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" aria-label={t('myFoods.edit', { name: food.name })} onClick={onEdit} className="min-h-12 rounded-pill bg-surface-2 px-3 text-sm font-semibold">
            {t('common.edit')}
          </button>
          <button type="button" aria-label={t('myFoods.delete', { name: food.name })} onClick={() => setConfirming(true)} className="min-h-12 min-w-12 rounded-pill bg-surface-2 font-bold">
            ×
          </button>
        </div>
      </div>
      {confirming && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
          <span className="flex-1 text-sm">{t('myFoods.confirmDelete', { name: food.name })}</span>
          <button type="button" onClick={() => void confirmDelete()} className="min-h-12 rounded-pill border-2 border-accent px-4 text-sm font-semibold">
            {t('myFoods.confirm')}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="min-h-12 rounded-pill bg-surface-2 px-4 text-sm font-semibold">
            {t('common.cancel')}
          </button>
        </div>
      )}
      {problem && (
        <p role="alert" className="text-sm font-semibold text-link">
          {problem}
        </p>
      )}
    </li>
  );
}
