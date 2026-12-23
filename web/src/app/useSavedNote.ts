import { useCallback, useEffect, useState } from 'react';

const SHOWN_MS = 4000;

/** Says "Saved" for a moment, as the sheet that saved something is already closed. */
export function useSavedNote() {
  const [savedAt, setSavedAt] = useState<number>();
  useEffect(() => {
    if (savedAt === undefined) return undefined;
    const timer = setTimeout(() => setSavedAt(undefined), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [savedAt]);
  const showSaved = useCallback(() => setSavedAt(Date.now()), []);
  return { saved: savedAt !== undefined, showSaved };
}
