import { createContext, useContext, useLayoutEffect } from 'react';

export const HeaderContext = createContext<(shown: boolean) => void>(() => undefined);

/** ORG-5f: a screen that renders this has the header above it: the logo and the language and theme switches. */
export function ShowHeader() {
  const setShown = useContext(HeaderContext);
  useLayoutEffect(() => {
    setShown(true);
    return () => setShown(false);
  }, [setShown]);
  return null;
}
