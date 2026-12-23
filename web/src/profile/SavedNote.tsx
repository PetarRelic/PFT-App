import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '../ui/numbers';

/** PRF-05b: the new target after a save, brought into view, as the form that was open can be longer than this screen. */
export function SavedNote({ kcal }: { kcal: number }) {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} role="status" tabIndex={-1} className="scroll-mt-20 rounded-control bg-tint px-4 py-3 text-sm font-semibold focus:outline-none">
      {t('profile.saved', { kcal: formatNumber(kcal, i18n.language) })}
    </p>
  );
}
