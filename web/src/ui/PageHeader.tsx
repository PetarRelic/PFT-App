import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../shell/icons';
import { RoundButton } from '../shell/RoundButton';

interface PageHeaderProps {
  id: string;
  title: string;
  onBack: () => void;
  titleRef?: Ref<HTMLHeadingElement>;
}

/** ORG-5a: Back and the title of a page that was opened from another one. */
export function PageHeader({ id, title, onBack, titleRef }: PageHeaderProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <RoundButton label={t('common.back')} onClick={onBack}>
        <BackIcon />
      </RoundButton>
      <h1 id={id} ref={titleRef} tabIndex={-1} className="scroll-mt-20 font-display text-2xl leading-tight font-bold tracking-tight focus:outline-none">
        {title}
      </h1>
    </div>
  );
}
