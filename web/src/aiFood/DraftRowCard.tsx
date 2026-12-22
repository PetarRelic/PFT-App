import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AiEstimate } from '../api/aiFoodLogTypes';
import type { Food } from '../api/mealTypes';
import type { MyFoodRequest } from '../api/scanTypes';
import type { Allergen } from '../api/types';
import { FoodPicker } from '../meals/FoodPicker';
import { FoodTag } from '../meals/FoodTag';
import { MacroLine } from '../meals/MacroLine';
import { MyFoodForm } from '../scan/MyFoodForm';
import { draftFor } from '../scan/myFoodForm';
import { FieldMessage } from '../ui/fields';
import { Tag } from '../ui/Tag';
import { nutrientsOf, rowName, validGrams, warnsAbout, withEstimate, withFood, withGrams, type DraftRow } from './mealDraft';

interface DraftRowCardProps {
  row: DraftRow;
  allergies: Allergen[];
  search: (query: string) => Promise<Food[]>;
  onChange: (row: DraftRow) => void;
  onRemove: () => void;
}

/** AIL-3, AIL-5: one food of the draft, with its grams, swap, values per 100 g and remove. */
export function DraftRowCard({ row, allergies, search, onChange, onRemove }: DraftRowCardProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState<'swap' | 'values'>();
  const id = useId();
  const name = rowName(row, i18n.language);
  const { content } = row;
  const toggle = (panel: 'swap' | 'values') => setOpen(open === panel ? undefined : panel);
  const update = (changed: DraftRow) => {
    onChange(changed);
    setOpen(undefined);
  };

  return (
    <li aria-label={name} className="flex flex-col gap-2.5 rounded-card bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
            {name}
            {content.kind === 'food' ? <FoodTag food={content.food} /> : <Tag>{t('aiFood.aiEstimate')}</Tag>}
          </span>
          <MacroLine nutrients={nutrientsOf(row)} />
          {warnsAbout(row, allergies) && <span className="text-xs font-semibold text-link">{t('meals.allergenWarning')}</span>}
        </div>
        <button type="button" aria-label={t('meals.remove', { name })} onClick={onRemove} className="min-h-11 min-w-11 shrink-0 rounded-pill bg-surface-2 font-bold">
          ×
        </button>
      </div>
      <GramsInput id={id} name={name} row={row} onChange={(text) => onChange(withGrams(row, text))} />
      <div className="flex flex-wrap gap-1.5">
        <PanelButton label={t('aiFood.swap')} name={t('aiFood.swapName', { name })} open={open === 'swap'} onClick={() => toggle('swap')} />
        {content.kind === 'estimate' && (
          <PanelButton label={t('aiFood.values')} name={t('aiFood.valuesOf', { name })} open={open === 'values'} onClick={() => toggle('values')} />
        )}
      </div>
      {open === 'swap' && <FoodPicker label={t('aiFood.insteadOf', { name })} search={search} onPick={(food) => update(withFood(row, food))} />}
      {open === 'values' && content.kind === 'estimate' && (
        <MyFoodForm
          initial={{ ...draftFor(content.estimate.per100g, i18n.language, 'AI_ESTIMATE'), name: content.estimate.name, group: content.estimate.group, allergens: content.estimate.allergens }}
          save={async (request) => estimateFrom(request)}
          onSaved={(estimate) => update(withEstimate(row, estimate))}
          saveLabel={t('aiFood.useValues')}
          withServing={false}
        />
      )}
    </li>
  );
}

function estimateFrom({ name, per100g, group, allergens, confirmedOdd }: MyFoodRequest): AiEstimate {
  return { name, per100g, group, allergens, ...(confirmedOdd ? { confirmedOdd } : {}) };
}

function GramsInput({ id, name, row, onChange }: { id: string; name: string; row: DraftRow; onChange: (text: string) => void }) {
  const { t } = useTranslation();
  const valid = validGrams(row) !== undefined;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          id={id}
          aria-label={t('meals.my.gramsOf', { name })}
          inputMode="decimal"
          autoComplete="off"
          value={row.gramsText}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={valid ? undefined : true}
          aria-describedby={valid ? undefined : `${id}-message`}
          className="min-h-11 w-20 rounded-control bg-surface-2 px-3 text-right font-display text-lg font-bold"
        />
        <span className="text-sm text-muted">{t('common.g')}</span>
        <span className="text-xs text-muted">{t(`aiFood.amount.${row.amountSource}`)}</span>
      </div>
      <FieldMessage id={`${id}-message`} message={valid ? undefined : t('meals.search.gramsRange')} />
    </div>
  );
}

function PanelButton({ label, name, open, onClick }: { label: string; name: string; open: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={name} aria-expanded={open} onClick={onClick} className="min-h-11 rounded-pill bg-surface-2 px-4 text-sm font-semibold">
      {label}
    </button>
  );
}
