import type { ReactNode } from 'react';

/** A short label beside a name, such as "Mine" or "AI estimate". */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="shrink-0 rounded-pill bg-tint px-2 py-0.5 text-[11px] font-bold tracking-wide text-link uppercase">{children}</span>;
}
