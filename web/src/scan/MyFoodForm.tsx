import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import { ALLERGENS } from '../api/types';
import type { LabelField, MyFood, MyFoodGroup, MyFoodRequest } from '../api/scanTypes';
import { Button } from '../ui/Button';
import { CheckboxList, FieldMessage } from '../ui/fields';
import { energyAddsUp, LABEL_FIELDS, problemsOf, requestFrom, valuesOf, type MyFoodDraft } from './myFoodForm';

export const MY_FOOD_GROUPS: readonly MyFoodGroup[] = [
  'OTHER', 'GRAINS', 'VEGETABLES', 'FRUIT', 'LEGUMES', 'NUTS_SEEDS', 'DAIRY', 'EGGS', 'POULTRY', 'RED_MEAT', 'PORK',
  'OFFAL', 'FISH', 'SEAFOOD', 'MUSHROOMS', 'FATS_OILS', 'SWEETS_SAUCES',
];

type SaveProblem = 'check' | 'taken' | 'limit' | 'failed' | 'offline';

interface MyFoodFormProps<Saved> {
  initial: MyFoodDraft;
  save: (request: MyFoodRequest) => Promise<Saved>;
  onSaved: (food: Saved) => void;
  /** SCN-5: after a scan, the empty values are marked as not found on the label. */
  markNotFound?: boolean;
  /** The save button's text; Save to my foods when missing. */
  saveLabel?: string;
  /** AIL-3: an AI estimate has no serving. */
  withServing?: boolean;
}

/** UI-13 Check step, UI-15, SCN-5: the my food form, pre-filled from a scan or empty, with the UFD-2 rules and the UFD-2a energy check. */
export function MyFoodForm<Saved = MyFood>({ initial, save, onSaved, markNotFound = false, saveLabel, withServing = true }: MyFoodFormProps<Saved>) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [labelSaysSo, setLabelSaysSo] = useState(false);
  const [apiFindsOdd, setApiFindsOdd] = useState(false);
  const [problem, setProblem] = useState<SaveProblem>();
  const [busy, setBusy] = useState(false);
  const problems = problemsOf(draft);
  const odd = problems.length === 0 && (apiFindsOdd || !energyAddsUp(valuesOf(draft)));
  const errorOf = (field: string) => (submitted && problems.includes(field) ? t(`scan.form.errors.${errorKey(field)}`) : undefined);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (problems.length > 0) {
      setProblem('check');
      return;
    }
    if (odd && !labelSaysSo) {
      setProblem(undefined);
      return;
    }
    setBusy(true);
    try {
      onSaved(await save(requestFrom(draft, odd && labelSaysSo)));
    } catch (error) {
      if (error instanceof ApiError && error.code === 'FOOD_ENERGY_MISMATCH') {
        setApiFindsOdd(true);
        setProblem(undefined);
      } else {
        setProblem(saveProblemOf(error));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
      <TextInput label={t('scan.form.name')} value={draft.name} onChange={(name) => setDraft({ ...draft, name })} error={errorOf('name')} />
      <fieldset className="flex flex-col gap-2.5">
        <legend className="pb-2 text-[15px] font-semibold">{t('scan.form.per100g')}</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {LABEL_FIELDS.map((field) => (
            <ValueInput
              key={field}
              field={field}
              value={draft.values[field]}
              notFound={markNotFound && initial.values[field] === ''}
              onChange={(text) => setDraft({ ...draft, values: { ...draft.values, [field]: text } })}
              error={errorOf(field)}
            />
          ))}
        </div>
      </fieldset>
      {withServing && (
        <TextInput label={t('scan.form.serving')} hint={t('scan.form.servingHint')} value={draft.servingText} inputMode="decimal" onChange={(servingText) => setDraft({ ...draft, servingText })} error={errorOf('servingG')} />
      )}
      <GroupSelect value={draft.group} onChange={(group) => setDraft({ ...draft, group })} />
      <CheckboxList
        legend={t('scan.form.allergens')}
        choices={ALLERGENS.map((allergen) => ({ value: allergen, label: t(`onboarding.food.${allergen}`) }))}
        values={draft.allergens}
        onChange={(allergens) => setDraft({ ...draft, allergens })}
      />
      {draft.barcode && <p className="text-sm text-muted">{t('scan.form.barcode', { code: draft.barcode })}</p>}
      {odd && <EnergyCheck checked={labelSaysSo} onChange={setLabelSaysSo} />}
      {problem && (
        <p role="alert" className="text-sm font-semibold text-link">
          {t(`scan.form.problems.${problem}`)}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {saveLabel ?? t('scan.form.save')}
      </Button>
      {draft.source === 'OFF' && <p className="text-xs text-muted">{t('scan.form.offCredit')}</p>}
    </form>
  );
}

function errorKey(field: string): string {
  return ['name', 'kcal', 'carbsG', 'sugarsG', 'saturatedFatG', 'servingG'].includes(field) ? field : 'value';
}

function saveProblemOf(error: unknown): SaveProblem {
  if (!(error instanceof ApiError)) {
    return 'failed';
  }
  const problems: Partial<Record<ApiError['code'], SaveProblem>> = { BARCODE_TAKEN: 'taken', MY_FOODS_LIMIT: 'limit', INVALID_INPUT: 'check', NETWORK: 'offline' };
  return problems[error.code] ?? 'failed';
}

interface TextInputProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  hint?: string;
  inputMode?: 'decimal';
}

function TextInput({ label, value, onChange, error, hint, inputMode }: TextInputProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex flex-wrap items-baseline gap-x-1.5">
        <label htmlFor={id} className="text-[15px] font-semibold">
          {label}
        </label>
        {hint && <span className="text-sm text-muted">{hint}</span>}
      </span>
      <input
        id={id}
        value={value}
        inputMode={inputMode}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        className="min-h-12 rounded-control border border-line bg-surface px-4 text-base"
      />
      <FieldMessage id={messageId} message={error} />
    </div>
  );
}

interface ValueInputProps {
  field: LabelField;
  value: string;
  notFound: boolean;
  onChange: (text: string) => void;
  error?: string;
}

/** SCN-5: one value per 100 g; a value the scan did not find is marked in the warn colour. */
function ValueInput({ field, value, notFound, onChange, error }: ValueInputProps) {
  const { t } = useTranslation();
  const id = useId();
  const noteId = `${id}-note`;
  const describedBy = [notFound ? noteId : undefined, error ? `${id}-message` : undefined].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1 rounded-control bg-surface px-3 py-2.5">
      <span className="flex flex-wrap items-baseline gap-x-1 text-xs font-semibold text-muted">
        <label htmlFor={id}>{t(`scan.form.fields.${field}`)}</label>
        {notFound && (
          <span id={noteId} className="text-link">
            {t('scan.form.notFound')}
          </span>
        )}
      </span>
      <span className="flex items-baseline gap-1">
        <input
          id={id}
          value={value}
          inputMode="decimal"
          autoComplete="off"
          placeholder={notFound ? t('scan.form.typeIt') : undefined}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="min-h-12 w-full min-w-0 border-0 bg-transparent font-display text-xl font-bold text-ink outline-none placeholder:text-sm placeholder:font-semibold placeholder:text-link"
        />
        <span className="text-sm text-muted">{field === 'kcal' ? t('common.kcal') : t('common.g')}</span>
      </span>
      <FieldMessage id={`${id}-message`} message={error} />
    </div>
  );
}

function GroupSelect({ value, onChange }: { value: MyFoodGroup; onChange: (group: MyFoodGroup) => void }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 rounded-card bg-surface px-5 py-3">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {t('scan.form.group')}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as MyFoodGroup)} className="min-h-12 rounded-control bg-surface-2 px-3 text-base font-semibold">
        {MY_FOOD_GROUPS.map((group) => (
          <option key={group} value={group}>
            {t(`scan.groups.${group}`)}
          </option>
        ))}
      </select>
    </div>
  );
}

function EnergyCheck({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2 rounded-card bg-tint p-4">
      <p className="text-sm font-semibold">{t('scan.form.odd')}</p>
      <label className="flex min-h-12 items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-accent" />
        {t('scan.form.confirmOdd')}
      </label>
    </div>
  );
}
