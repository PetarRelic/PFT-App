import type { FormEvent, ReactNode } from 'react';
import { Button } from '../../ui/Button';

interface StepFormProps {
  children: ReactNode;
  submitLabel: string;
  saving: boolean;
  general?: string;
  canSubmit?: boolean;
  onSubmit: () => void;
}

/** The fields of one step and its Next (or Save) button at the bottom, in thumb reach (ONB-3). */
export function StepForm({ children, submitLabel, saving, general, canSubmit = true, onSubmit }: StepFormProps) {
  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {children}
      {general && (
        <p role="alert" className="rounded-control bg-surface px-4 py-3 text-sm font-medium text-link">
          {general}
        </p>
      )}
      <Button type="submit" disabled={saving || !canSubmit} className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
