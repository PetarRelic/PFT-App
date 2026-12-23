import type { ReactNode } from 'react';

interface RoundButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  children: ReactNode;
}

/** A round button with only an icon, named for screen readers. */
export function RoundButton({ label, onClick, disabled = false, children }: RoundButtonProps) {
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="flex size-12 flex-none items-center justify-center rounded-pill border border-line bg-surface disabled:opacity-40">
      {children}
    </button>
  );
}
