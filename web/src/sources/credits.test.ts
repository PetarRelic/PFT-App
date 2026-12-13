// @vitest-environment node
import { BUNDLED_SCANNER_PACKAGES, SCANNER_FILES } from '../scan/scannerFiles';
import { SOFTWARE_CREDITS } from './credits';

describe('SRC-3: the Sources page names every scanner package the build ships', () => {
  const credited = SOFTWARE_CREDITS.flatMap((credit) => credit.packages);

  it.each([...new Set([...SCANNER_FILES.map((file) => file.package), ...BUNDLED_SCANNER_PACKAGES])])('SRC-3: %s is credited', (name) => {
    expect(credited).toContain(name);
  });
});
