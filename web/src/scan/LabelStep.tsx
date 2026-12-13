import { useId, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { LabelValues } from '../api/scanTypes';
import { Button } from '../ui/Button';
import { DEFAULT_CROP, type CropBox } from './crop';
import { CropEditor } from './CropEditor';
import { missingRequired, REQUIRED_FIELDS } from './myFoodForm';
import type { ScanTools } from './scanTools';

type Reading = 'idle' | 'preparing' | 'reading' | 'failed';

export interface LabelPhoto {
  file: Blob;
  url: string;
}

interface LabelStepProps {
  tools: Pick<ScanTools, 'readLabel' | 'photoUrl' | 'forgetPhoto'>;
  parse: (text: string) => Promise<LabelValues>;
  /** SCN-7: how long reading may take before it counts as failed. */
  timeoutMs: number;
  onValues: (values: LabelValues) => void;
  /** SCN-7: the photo goes along to show above the form; whoever gets it forgets it when done. */
  onTypeValues: (photo: LabelPhoto) => void;
}

/** SCN-1, SCN-2, SCN-7: take or pick a photo, crop it to the table, read it on the phone and parse the text in the API. */
export function LabelStep({ tools, parse, timeoutMs, onValues, onTypeValues }: LabelStepProps) {
  const { t } = useTranslation();
  const [photo, setPhoto] = useState<LabelPhoto>();
  const [box, setBox] = useState<CropBox>(DEFAULT_CROP);
  const [reading, setReading] = useState<Reading>('idle');

  function forget(chosen: LabelPhoto | undefined) {
    if (chosen) {
      tools.forgetPhoto(chosen.url);
    }
    setPhoto(undefined);
  }

  function choose(file: Blob) {
    setPhoto({ file, url: tools.photoUrl(file) });
    setBox(DEFAULT_CROP);
    setReading('idle');
  }

  async function read(chosen: LabelPhoto) {
    setReading('preparing');
    try {
      const text = await withTimeout(
        tools.readLabel(chosen.file, box, () => setReading('reading')),
        timeoutMs,
      );
      const values = await parse(text);
      if (missingRequired(values).length === REQUIRED_FIELDS.length) {
        setReading('failed');
        return;
      }
      forget(chosen);
      onValues(values);
    } catch {
      setReading('failed');
    }
  }

  if (!photo) {
    return <PhotoChoice onChoose={choose} />;
  }
  if (reading === 'failed') {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="text-base font-semibold text-link">
          {t('scan.photo.failed')}
        </p>
        <Button onClick={() => onTypeValues(photo)}>{t('scan.photo.typeValues')}</Button>
        <Button variant="secondary" onClick={() => forget(photo)}>
          {t('scan.photo.another')}
        </Button>
      </div>
    );
  }
  const busy = reading === 'preparing' || reading === 'reading';
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">{t('scan.photo.cropHint')}</p>
      <CropEditor photoUrl={photo.url} box={box} onChange={setBox} />
      <p className="flex items-center gap-2 text-sm text-muted">
        <span aria-hidden="true">🔒</span>
        {t('scan.photo.private')}
      </p>
      {busy && (
        <p role="status" className="text-sm font-semibold">
          {t(reading === 'preparing' ? 'scan.photo.preparing' : 'scan.photo.reading')}
        </p>
      )}
      <Button disabled={busy} onClick={() => void read(photo)}>
        {t('scan.photo.read')}
      </Button>
      <Button variant="secondary" disabled={busy} onClick={() => forget(photo)}>
        {t('scan.photo.another')}
      </Button>
    </div>
  );
}

/** SCN-1: the camera or the gallery; both give a file that stays on the phone. */
function PhotoChoice({ onChoose }: { onChoose: (file: Blob) => void }) {
  const { t } = useTranslation();
  const cameraId = useId();
  const galleryId = useId();
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onChoose(file);
    }
  };
  const fileButton = 'flex min-h-14 cursor-pointer items-center justify-center rounded-pill px-6 text-base font-semibold has-focus-visible:outline-2 has-focus-visible:outline-focus';
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">{t('scan.photo.howTo')}</p>
      <label htmlFor={cameraId} className={`${fileButton} bg-accent text-accent-ink`}>
        {t('scan.photo.take')}
        <input id={cameraId} type="file" accept="image/*" capture="environment" onChange={pick} className="sr-only" />
      </label>
      <label htmlFor={galleryId} className={`${fileButton} border border-line bg-surface`}>
        {t('scan.photo.pick')}
        <input id={galleryId} type="file" accept="image/*" onChange={pick} className="sr-only" />
      </label>
    </div>
  );
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Reading took too long')), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
