import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import { ApiError } from '../api/ApiError';
import type { LabelValues, MyFood, ProductFacts } from '../api/scanTypes';
import { Button } from '../ui/Button';
import { BarcodeStep } from './BarcodeStep';
import { LabelStep, type LabelPhoto } from './LabelStep';
import { MyFoodForm } from './MyFoodForm';
import { draftFromLookup } from './myFoodText';
import { phoneScanTools, type ScanTools } from './scanTools';

export type { ScanTools } from './scanTools';
export type ScanApi = Pick<PftApi, 'lookUpBarcode' | 'parseLabel' | 'addMyFood'>;

export type FoundHow = 'mine' | 'saved';
type Step = 'barcode' | 'photo' | 'check';
const STEPS: readonly Step[] = ['barcode', 'photo', 'check'];
type Note = 'looking' | 'notFound' | 'missing' | 'busy' | 'invalid' | 'offline';

/** SCN-7: reading longer than this counts as a failed read. */
const READ_TIMEOUT_MS = 20_000;

interface Found {
  code?: string;
  product?: ProductFacts;
  label?: LabelValues;
  photo?: LabelPhoto;
}

interface ScanScreenProps {
  api: ScanApi;
  tools?: ScanTools;
  /** BAR-2, UI-14: the food, found among my foods (UFD-5) or saved here. */
  onFound: (food: MyFood, how: FoundHow) => void;
  onBack: () => void;
  isOnline?: () => boolean;
  readTimeoutMs?: number;
}

/** UI-13: Scan a food in three steps (Barcode, Label photo, Check), per the mock-up. */
export function ScanScreen({ api, tools = phoneScanTools, onFound, onBack, isOnline = () => navigator.onLine, readTimeoutMs = READ_TIMEOUT_MS }: ScanScreenProps) {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState<Step>('barcode');
  const [note, setNote] = useState<Note>();
  const [found, setFound] = useState<Found>({});
  const online = isOnline();

  useEffect(() => () => (found.photo ? tools.forgetPhoto(found.photo.url) : undefined), [tools, found.photo]);

  function showCheck(next: Found) {
    setFound(next);
    setNote(undefined);
    setStep('check');
  }

  async function lookUp(code: string) {
    setNote('looking');
    setFound({ code });
    try {
      const lookup = await api.lookUpBarcode(code);
      if (lookup.result === 'MINE' && lookup.myFood) {
        onFound(lookup.myFood, 'mine');
      } else if (lookup.result === 'OFF' && lookup.product) {
        setFound({ code: lookup.code, product: lookup.product });
        setStep('check');
        setNote(lookup.missing?.length ? 'missing' : undefined);
      } else {
        setFound({ code: lookup.code });
        setStep('photo');
        setNote('notFound');
      }
    } catch (error) {
      setFound({});
      setNote(lookupProblemOf(error));
    }
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="scan-title">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label={t('scan.back')} className="min-h-11 min-w-11 rounded-pill bg-surface-2 font-bold">
          ‹
        </button>
        <h1 id="scan-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
          {t('scan.title')}
        </h1>
      </div>
      <StepBar current={step} />
      {!online && <p className="text-base font-semibold text-link">{t('scan.offline')}</p>}
      {online && <NoteLine note={note} code={found.code} />}
      {online && step === 'barcode' && <BarcodeStep tools={tools} onCode={(code) => void lookUp(code)} onSkip={() => setStep('photo')} />}
      {online && step === 'photo' && (
        <LabelStep
          tools={tools}
          parse={api.parseLabel}
          timeoutMs={readTimeoutMs}
          onValues={(label) => showCheck({ ...found, label })}
          onTypeValues={(photo) => showCheck({ ...found, label: {}, photo })}
        />
      )}
      {online && step === 'check' && (
        <div className="flex flex-col gap-4">
          {found.photo && <img src={found.photo.url} alt={t('scan.photo.alt')} className="max-h-72 w-full rounded-card object-contain" />}
          {note === 'missing' && (
            <Button variant="secondary" onClick={() => setStep('photo')}>
              {t('scan.photoTable')}
            </Button>
          )}
          <MyFoodForm initial={draftFromLookup(found.code, found.product, i18n.language, found.label)} markNotFound save={api.addMyFood} onSaved={(food) => onFound(food, 'saved')} />
        </div>
      )}
    </section>
  );
}

function lookupProblemOf(error: unknown): Note {
  if (error instanceof ApiError && error.code === 'INVALID_INPUT') {
    return 'invalid';
  }
  return error instanceof ApiError && error.code === 'NETWORK' ? 'offline' : 'busy';
}

function NoteLine({ note, code }: { note?: Note; code?: string }) {
  const { t } = useTranslation();
  if (!note) {
    return null;
  }
  const keys: Record<Note, string> = {
    looking: 'scan.barcode.looking',
    notFound: 'scan.barcode.notFound',
    missing: 'scan.barcode.missing',
    busy: 'scan.busy',
    invalid: 'scan.barcode.invalid',
    offline: 'scan.offline',
  };
  return (
    <p role={note === 'looking' ? 'status' : undefined} className={`rounded-card p-4 text-sm font-semibold ${note === 'looking' ? 'bg-surface' : 'bg-tint'}`}>
      {t(keys[note], { code })}
    </p>
  );
}

function StepBar({ current }: { current: Step }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t('scan.steps.label')} className="grid grid-cols-3 gap-1.5 rounded-pill bg-surface-2 p-1">
      {STEPS.map((step) => (
        <li
          key={step}
          aria-current={step === current ? 'step' : undefined}
          className="flex min-h-11 items-center justify-center rounded-pill px-2 text-center text-xs font-semibold text-muted aria-[current=step]:bg-surface aria-[current=step]:text-ink aria-[current=step]:shadow-sm"
        >
          {t(`scan.steps.${step}`)}
        </li>
      ))}
    </ol>
  );
}
