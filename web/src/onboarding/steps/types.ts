import type { StopReason } from '../fieldErrors';

/** What every step form gets, in the questionnaire and in Profile (PRF-05). */
export interface StepProps<T> {
  initial?: T;
  submitLabel: string;
  onSave: (value: T) => Promise<void>;
  onStop?: (reason: StopReason) => void;
}
