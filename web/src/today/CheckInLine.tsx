import { useTranslation } from 'react-i18next';
import type { CheckIn } from '../api/progressTypes';
import { NextIcon } from '../shell/icons';

/** ORG-9b: the weekly check-in, only while its suggestion waits for my answer. It is answered on Progress. */
export function CheckInLine({ checkIn, onOpen }: { checkIn: CheckIn | undefined; onOpen: () => void }) {
  const { t } = useTranslation();
  if (!checkIn?.suggestion || checkIn.answer) {
    return null;
  }
  return (
    <button type="button" onClick={onOpen} className="flex min-h-14 items-center justify-between gap-3 rounded-card bg-tint px-5 py-3 text-left text-[15px] font-semibold">
      {t('today.checkInWaiting')}
      <NextIcon />
    </button>
  );
}
