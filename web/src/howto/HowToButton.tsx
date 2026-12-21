import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { exerciseName } from '../workout/gymText';
import { hasHowTo } from './howtoCatalogue';
import { HowToSheet, type HowToExercise } from './HowToSheet';

/** HOW-2: opens the How to sheet; HOW-3: hidden for exercises with no how-to (my own exercises). */
export function HowToButton({ exercise, className = '' }: { exercise: HowToExercise; className?: string }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!hasHowTo(exercise.exerciseId)) {
    return null;
  }
  return (
    <>
      <button
        type="button"
        aria-label={t('howTo.open', { name: exerciseName(exercise, i18n.language) })}
        onClick={() => setOpen(true)}
        className={['flex min-h-11 items-center gap-1.5 rounded-pill border border-line px-3 text-sm font-semibold', className].join(' ').trim()}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01" />
        </svg>
        {t('howTo.button')}
      </button>
      {open && <HowToSheet exercise={exercise} onClose={() => setOpen(false)} />}
    </>
  );
}
