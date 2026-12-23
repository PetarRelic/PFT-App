import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CARD_TIMES, saveCardTime, savedCardTime } from './dinnerCardRules';

/** DIN-10b, ORG-5c: from what time Today opens the dinner ideas (ORG-2a). Saved on this phone (decision 1). */
export function DinnerTimeSetting() {
  const { t } = useTranslation();
  const id = useId();
  const [time, setTime] = useState(savedCardTime);

  const pick = (next: string) => {
    saveCardTime(next);
    setTime(next);
  };
  return (
    <div className="flex flex-col gap-1 rounded-card bg-surface p-5">
      <div className="flex min-h-12 items-center justify-between gap-3">
        <label htmlFor={id} className="font-semibold">
          {t('dinner.time.label')}
        </label>
        <select id={id} value={time} onChange={(event) => pick(event.target.value)} className="min-h-12 rounded-control border border-line bg-surface px-3 font-semibold">
          {CARD_TIMES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm text-muted">{t('dinner.time.hint')}</p>
    </div>
  );
}
