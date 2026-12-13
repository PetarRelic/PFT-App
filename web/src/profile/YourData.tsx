import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import type { ExportFile } from '../api/apiClient';
import { Button } from '../ui/Button';
import { saveFile } from './saveFile';
import { SOURCES_PATH } from '../sources/sourcesPath';

interface YourDataProps {
  exportMyData: () => Promise<ExportFile>;
  save?: (file: ExportFile) => void;
}

type Problem = 'failed' | 'offline';

function problemOf(error: unknown): Problem {
  return error instanceof ApiError && error.code === 'NETWORK' ? 'offline' : 'failed';
}

/** PRIV-01a, PRIV-01h: download everything the app stores about me as one file, with a link to the privacy notice. */
export function YourData({ exportMyData, save = saveFile }: YourDataProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>();

  async function download() {
    setBusy(true);
    setProblem(undefined);
    try {
      save(await exportMyData());
    } catch (error) {
      setProblem(problemOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-card bg-surface-2 p-5">
      <h2 id={titleId} className="font-display text-xl font-bold">
        {t('profile.yourData.title')}
      </h2>
      <p className="text-sm">{t('profile.yourData.body')}</p>
      {problem && (
        <p role="alert" className="text-sm font-medium text-link">
          {t(problem === 'offline' ? 'offline.needsConnection' : 'profile.yourData.failed')}
        </p>
      )}
      <Button variant="secondary" disabled={busy} onClick={() => void download()}>
        {t(busy ? 'profile.yourData.preparing' : 'profile.yourData.download')}
      </Button>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <a href="/privacy" className="text-sm font-semibold text-link underline">
          {t('profile.yourData.privacyLink')}
        </a>
        <a href={SOURCES_PATH} className="text-sm font-semibold text-link underline">
          {t('profile.yourData.sourcesLink')}
        </a>
      </div>
    </section>
  );
}
