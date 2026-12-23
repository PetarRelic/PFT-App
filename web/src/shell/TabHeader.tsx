import { use, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ProfileIcon } from './icons';
import { RoundButton } from './RoundButton';
import { TabPageContext } from './tabPage';

interface TabHeaderProps {
  id: string;
  title: string;
  /** A small line above the title. */
  eyebrow?: string;
  /** Buttons between the title and the Profile icon. */
  children?: ReactNode;
}

/** ORG-7a, ORG-7b: the top of a tab's main page, with the Profile icon. While it is shown, so is the Log button. */
export function TabHeader({ id, title, eyebrow, children }: TabHeaderProps) {
  const { t } = useTranslation();
  const { openProfile, showLogButton } = use(TabPageContext);
  useEffect(() => {
    showLogButton(true);
    return () => showLogButton(false);
  }, [showLogButton]);

  return (
    <div className="flex items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && <span className="text-[13px] font-medium tracking-wider text-muted uppercase">{eyebrow}</span>}
        <h1 id={id} tabIndex={-1} className="font-display text-3xl leading-tight font-bold tracking-tight focus:outline-none">
          {title}
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {children}
        <RoundButton label={t('nav.profile')} onClick={openProfile} disabled={!openProfile}>
          <ProfileIcon size={22} />
        </RoundButton>
      </div>
    </div>
  );
}
