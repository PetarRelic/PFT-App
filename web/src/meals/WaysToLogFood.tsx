import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { DescribeIcon, ScanIcon, SearchIcon } from '../shell/icons';

export interface WaysToLogFoodProps {
  /** ORG-3d: missing without AI logging, and Describe with it. */
  onDescribe?: () => void;
  onScan: () => void;
  onSearch: () => void;
  disabled?: boolean;
}

/** ORG-3a, ORG-7c: Describe, Scan and Search, side by side. */
export function WaysToLogFood({ onDescribe, onScan, onSearch, disabled = false }: WaysToLogFoodProps) {
  const { t } = useTranslation();
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-2">
      {onDescribe && <WayToLog Icon={DescribeIcon} text={t('meals.log.describe')} onClick={onDescribe} disabled={disabled} />}
      <WayToLog Icon={ScanIcon} text={t('meals.log.scan')} onClick={onScan} disabled={disabled} />
      <WayToLog Icon={SearchIcon} text={t('meals.log.search')} onClick={onSearch} disabled={disabled} />
    </div>
  );
}

function WayToLog({ Icon, text, onClick, disabled }: { Icon: ComponentType; text: string; onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="motion-press flex min-h-18 min-w-0 flex-col items-center justify-center gap-1.5 rounded-control bg-surface-2 px-1 py-2.5 text-sm font-semibold disabled:opacity-40"
    >
      <span className="text-link">
        <Icon />
      </span>
      {text}
    </button>
  );
}
