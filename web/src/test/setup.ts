import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

const runsInBrowserEnvironment = typeof document !== 'undefined';

afterEach(() => {
  if (!runsInBrowserEnvironment) {
    return;
  }
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('lang');
});
