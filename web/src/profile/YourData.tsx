import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import type { ExportFile } from '../api/apiClient';
import { Button } from '../ui/Button';
import { saveFile } from './saveFile';

interface YourDataProps {
  exportMyData: () => Promise<ExportFile>;
  save?: (file: ExportFile) => void;
}

type Problem = 'failed' | 'offline';

function problemOf(error: unknown): Problem {
  return error instanceof ApiError && error.code === 'NETWORK' ? 'offline' : 'failed';
}

/** PRIV-01a, PRIV-01h: download everything the app stores about me as one file. */
export function YourData({ exportMyData, save = saveFile }: YourDataProps) {
  const { t } = useTranslation();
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
    <section aria-label={t('profile.yourData.download')} className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <p className="text-sm">{t('profile.yourData.body')}</p>
      {problem && (
        <p role="alert" className="text-sm font-medium text-link">
          {t(problem === 'offline' ? 'offline.needsConnection' : 'profile.yourData.failed')}
        </p>
      )}
      <Button variant="secondary" disabled={busy} onClick={() => void download()}>
        {t(busy ? 'profile.yourData.preparing' : 'profile.yourData.download')}
      </Button>
    </section>
  );
}
