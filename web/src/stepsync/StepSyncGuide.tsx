import { useTranslation } from 'react-i18next';
import { CopyButton } from './CopyButton';
import { copyToClipboard, stepSyncUrl } from './stepSyncText';

const STEPS = ['key', 'shortcut', 'find', 'sum', 'send', 'test', 'automation'] as const;
const TROUBLE = ['key', 'slow', 'health'] as const;
const HEADER_NAME = 'Authorization';

interface StepSyncGuideProps {
  /** The web app's own address; the shortcut sends to it (SYNC-14a). */
  origin?: string;
  copy?: (text: string) => Promise<void>;
}

/** SYNC-13, SYNC-14: how to set up the iPhone shortcut and its 23:00 automation, step by step. Opens without login. */
export function StepSyncGuide({ origin = window.location.origin, copy = copyToClipboard }: StepSyncGuideProps) {
  const { t } = useTranslation();
  const url = stepSyncUrl(origin);
  return (
    <article className="flex flex-col gap-5" aria-labelledby="step-sync-guide-title">
      <a href="/" className="self-start text-sm font-semibold text-link underline">
        {t('stepSync.guide.back')}
      </a>
      <h1 id="step-sync-guide-title" className="font-display text-3xl font-bold tracking-tight">
        {t('stepSync.guide.title')}
      </h1>
      <p>{t('stepSync.guide.intro')}</p>
      <section className="flex flex-col gap-3 rounded-card bg-surface-2 p-5">
        <CopyField label={t('stepSync.guide.addressLabel')} value={url} copyLabel={t('stepSync.guide.copyAddress')} copy={copy} />
        <CopyField label={t('stepSync.guide.headerLabel')} value={HEADER_NAME} copyLabel={t('stepSync.guide.copyHeader')} copy={copy} />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">{t('stepSync.guide.stepsTitle')}</h2>
        <ol className="flex list-decimal flex-col gap-3 pl-6 text-[15px] leading-relaxed">
          {STEPS.map((step) => (
            <li key={step}>{t(`stepSync.guide.steps.${step}`)}</li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">{t('stepSync.guide.backupTitle')}</h2>
        <p className="text-[15px] leading-relaxed">{t('stepSync.guide.backupBody')}</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">{t('stepSync.guide.troubleTitle')}</h2>
        {TROUBLE.map((item) => (
          <p key={item} className="text-[15px] leading-relaxed">
            {t(`stepSync.guide.trouble.${item}`)}
          </p>
        ))}
      </section>
    </article>
  );
}

interface CopyFieldProps {
  label: string;
  value: string;
  copyLabel: string;
  copy: (text: string) => Promise<void>;
}

function CopyField({ label, value, copyLabel, copy }: CopyFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <code className="rounded-control bg-surface p-3 font-mono text-sm break-all select-all">{value}</code>
      <CopyButton text={value} label={copyLabel} copy={copy} />
    </div>
  );
}
