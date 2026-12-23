import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { MealsIcon, PlanIcon, PlusIcon, ProgressIcon, TodayIcon } from '../shell/icons';

export type Tab = 'today' | 'training' | 'food' | 'progress';
const TABS: { tab: Tab; Icon: ComponentType<{ size?: number }> }[] = [
  { tab: 'today', Icon: TodayIcon },
  { tab: 'training', Icon: PlanIcon },
  { tab: 'food', Icon: MealsIcon },
  { tab: 'progress', Icon: ProgressIcon },
];

interface TabBarProps {
  current: Tab;
  onChange: (tab: Tab) => void;
  onlyToday: boolean;
}

/** LOOK-1, ORG-7a: the four tabs at the bottom of the screen, above the phone's home indicator. */
export function TabBar({ current, onChange, onlyToday }: TabBarProps) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('nav.label')} className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[max(env(safe-area-inset-bottom),8px)]">
      <ul className="mx-auto grid max-w-xl grid-cols-4 px-2 pt-2">
        {TABS.map(({ tab, Icon }) => (
          <li key={tab} className="flex justify-center">
            <button
              type="button"
              aria-current={current === tab ? 'page' : undefined}
              disabled={onlyToday && tab !== 'today'}
              onClick={() => onChange(tab)}
              className="motion-press group flex min-h-13 w-full max-w-24 flex-col items-center justify-center gap-0.5 rounded-control text-xs font-medium text-muted disabled:opacity-40 aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <span className="group-aria-[current=page]:text-accent">
                <Icon size={22} />
              </span>
              {t(`nav.${tab}`)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** ORG-7b: floats just above the tabs, at the right edge of the page. "Saved" shows beside it after something was logged. */
export function LogButton({ shown, justSaved, onClick }: { shown: boolean; justSaved: boolean; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),8px)+77px)] z-10 mx-auto flex max-w-xl items-center justify-end gap-3 px-5">
      <p role="status" className="rounded-pill bg-ink px-4 py-2 text-sm font-semibold text-bg empty:hidden">
        {shown && justSaved ? t('log.saved') : ''}
      </p>
      {shown && (
        <button
          type="button"
          aria-label={t('log.open')}
          aria-haspopup="dialog"
          onClick={onClick}
          className="motion-press pointer-events-auto flex size-16 flex-none items-center justify-center rounded-pill bg-accent text-accent-ink shadow-lg shadow-black/25"
        >
          <PlusIcon />
        </button>
      )}
    </div>
  );
}
