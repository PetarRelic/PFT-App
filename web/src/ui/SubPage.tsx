import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useBack } from '../navigation/useBack';
import { BackIcon } from '../shell/icons';

interface SubPageProps {
  title: string;
  onBack: () => void;
  children: ReactNode;
}

/** ORG-5a, ORG-6a: a page opened from a row, with its own Back. A11Y-4: the focus starts at its title. */
export function SubPage({ title, onBack, children }: SubPageProps) {
  const { t } = useTranslation();
  const id = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useBack(onBack);
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <section className="flex flex-col gap-5" aria-labelledby={id}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label={t('common.back')} className="flex size-12 flex-none items-center justify-center rounded-pill border border-line bg-surface">
          <BackIcon />
        </button>
        <h1 id={id} ref={titleRef} tabIndex={-1} className="scroll-mt-20 font-display text-2xl leading-tight font-bold tracking-tight focus:outline-none">
          {title}
        </h1>
      </div>
      {children}
    </section>
  );
}
