import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { useInstallOption, usePendingUpdate } from './PwaContext';

/** PWA-2: Install the app in Profile when the browser offers it, or the iPhone how-to. Nothing when installed. */
export function InstallApp() {
  const { t } = useTranslation();
  const option = useInstallOption();
  if (option.kind === 'none') {
    return null;
  }
  return (
    <section aria-labelledby="install-title" className="flex flex-col gap-2 rounded-card bg-surface p-5">
      <h2 id="install-title" className="font-display text-xl font-bold">
        {t('pwa.install.title')}
      </h2>
      <p className="text-sm text-muted">{t('pwa.install.why')}</p>
      {option.kind === 'prompt' ? (
        <Button className="self-start" onClick={() => void option.install()}>
          {t('pwa.install.button')}
        </Button>
      ) : (
        <p className="text-sm font-semibold">{t('pwa.install.ios')}</p>
      )}
    </section>
  );
}

/** PWA-4: a new version waits for Reload, so a workout in progress is never lost. */
export function UpdateBar() {
  const { t } = useTranslation();
  const apply = usePendingUpdate();
  if (!apply) {
    return null;
  }
  return (
    <div role="status" className="flex items-center justify-between gap-3 rounded-control bg-ink px-4 py-2 text-bg">
      <span className="text-sm font-semibold">{t('pwa.update.ready')}</span>
      <button type="button" onClick={apply} className="motion-press min-h-11 rounded-pill bg-accent px-4 text-sm font-semibold text-accent-ink">
        {t('pwa.update.reload')}
      </button>
    </div>
  );
}
