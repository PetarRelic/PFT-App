import { useId, type ReactNode } from 'react';

export function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <span id={id} className="text-sm font-medium text-link">
      {message}
    </span>
  );
}

/** What went wrong with the form as a whole. */
export function FormProblem({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p role="alert" className="text-sm font-medium text-link">
      {message}
    </p>
  );
}

interface NumberFieldProps {
  label: string;
  unit: string;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  hint?: string;
  decimal?: boolean;
}

/** ONB-3: opens the number keyboard on phones; ONB-4: accepts a decimal comma. */
export function NumberField({ label, unit, value, onChange, error, hint, decimal = true }: NumberFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className="flex flex-col gap-2 rounded-card bg-surface px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <label htmlFor={id} className="text-[15px] font-semibold">
            {label}
          </label>
          {hint && <span className="text-sm text-muted">{hint}</span>}
        </div>
        <div className="flex h-13 items-center gap-1.5 rounded-control bg-surface-2 px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <input
            id={id}
            inputMode={decimal ? 'decimal' : 'numeric'}
            autoComplete="off"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? messageId : undefined}
            className="h-full w-20 border-0 bg-transparent text-right font-display text-[22px] font-bold text-ink outline-none"
          />
          <span className="text-sm text-muted">{unit}</span>
        </div>
      </div>
      <FieldMessage id={messageId} message={error} />
    </div>
  );
}

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
  aside?: ReactNode;
}

interface ChoiceListProps<T extends string> {
  legend: string;
  choices: Choice<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  error?: string;
  columns?: boolean;
  /** For a page whose title already says the same. */
  hideLegend?: boolean;
}

/** One choice from a few, as large radio cards. */
export function ChoiceList<T extends string>({ legend, choices, value, onChange, error, columns = false, hideLegend = false }: ChoiceListProps<T>) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className={hideLegend ? 'sr-only' : 'pb-2.5 text-[15px] font-semibold'}>{legend}</legend>
      <div className={columns ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3' : 'flex flex-col gap-2.5'}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-14 cursor-pointer items-center gap-3.5 rounded-[18px] border-2 border-transparent bg-surface px-4 py-3 has-checked:border-accent has-checked:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-focus"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              className="size-5 shrink-0 accent-accent"
            />
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-base font-semibold">{choice.label}</span>
              {choice.hint && <span className="text-sm text-muted">{choice.hint}</span>}
            </span>
            {choice.aside}
          </label>
        ))}
      </div>
      <FieldMessage id={`${name}-message`} message={error} />
    </fieldset>
  );
}

interface CheckboxListProps<T extends string> {
  legend: string;
  hint?: string;
  choices: Choice<T>[];
  values: readonly T[];
  onChange: (values: T[]) => void;
  disabled?: readonly T[];
}

/** Any number of choices, as chips. */
export function CheckboxList<T extends string>({ legend, hint, choices, values, onChange, disabled = [] }: CheckboxListProps<T>) {
  function toggle(value: T) {
    onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  }
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="pb-1 text-[15px] font-semibold">{legend}</legend>
      {hint && <span className="text-sm text-muted">{hint}</span>}
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-12 cursor-pointer items-center gap-2 rounded-pill border-2 border-line bg-surface px-4 text-sm font-semibold has-checked:border-accent has-checked:bg-tint has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-focus"
          >
            <input
              type="checkbox"
              checked={values.includes(choice.value)}
              disabled={disabled.includes(choice.value)}
              onChange={() => toggle(choice.value)}
              className="size-4 accent-accent"
            />
            {choice.label}
            {choice.hint && <span className="font-normal text-muted">{choice.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
