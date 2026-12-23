import { useEffect, useRef } from 'react';
import { createBackStack } from './backStack';

const backStack = createBackStack(window);

/** ORG-6a: while active, Back calls onBack instead of leaving the app. The thing opened last gets it first. */
export function useBack(onBack: () => void, active = true) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => (active ? backStack.add(() => latest.current()) : undefined), [active]);
}
