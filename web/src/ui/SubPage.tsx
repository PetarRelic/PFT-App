import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useBack } from '../navigation/useBack';
import { PageHeader } from './PageHeader';

interface SubPageProps {
  title: string;
  onBack: () => void;
  /** While something opened on the page takes all of it. */
  headerHidden?: boolean;
  children: ReactNode;
}

/** ORG-5a, ORG-6a: a page opened from a row, with its own Back. A11Y-4: the focus starts at its title. */
export function SubPage({ title, onBack, headerHidden = false, children }: SubPageProps) {
  const id = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useBack(onBack);
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <section className="flex flex-col gap-5" aria-labelledby={id}>
      <div hidden={headerHidden}>
        <PageHeader id={id} title={title} onBack={onBack} titleRef={titleRef} />
      </div>
      {children}
    </section>
  );
}
