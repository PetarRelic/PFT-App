import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ScanTools } from './scanTools';

/** BAR-1: how often a camera frame is checked for a barcode. */
const READ_EVERY_MS = 250;
const VIBRATION_MS = 80;

interface BarcodeStepProps {
  tools: Pick<ScanTools, 'openCamera' | 'barcodeReader'>;
  onCode: (code: string) => void;
  onSkip: () => void;
}

/** BAR-1: reads a barcode with the back camera, or takes it typed; the label photo is one tap away. */
export function BarcodeStep({ tools, onCode, onSkip }: BarcodeStepProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const [typed, setTyped] = useState('');
  const { videoRef, state } = useBarcodeCamera(tools, onCode);

  function submit(event: FormEvent) {
    event.preventDefault();
    const code = typed.replace(/\s/g, '');
    if (code) {
      onCode(code);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-card bg-[#11110F]">
        <video ref={videoRef} muted playsInline className={state === 'on' ? 'absolute inset-0 size-full object-cover' : 'hidden'} />
        <div aria-hidden="true" className="relative h-1/3 w-3/4 rounded-control border-4 border-accent" />
        <p className="absolute inset-x-3 bottom-3 text-center text-sm font-semibold text-white">
          {state === 'off' ? t('scan.barcode.noCamera') : state === 'starting' ? t('scan.barcode.starting') : t('scan.barcode.aim')}
        </p>
      </div>
      <form onSubmit={submit} className="flex items-end gap-2">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor={inputId} className="text-[15px] font-semibold">
            {t('scan.barcode.code')}
          </label>
          <input id={inputId} inputMode="numeric" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} className="min-h-12 rounded-control border border-line bg-surface px-4 text-base tracking-wider" />
        </div>
        <button type="submit" className="min-h-12 rounded-pill bg-surface-2 px-5 text-sm font-semibold">
          {t('scan.barcode.find')}
        </button>
      </form>
      <button type="button" onClick={onSkip} className="min-h-12 self-start text-sm font-semibold text-link underline">
        {t('scan.barcode.skip')}
      </button>
    </div>
  );
}

type CameraState = 'starting' | 'on' | 'off';

/** BAR-1: runs the camera while the step is open and stops it when a code is read or the step closes. */
function useBarcodeCamera(tools: BarcodeStepProps['tools'], onCode: (code: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>('starting');
  const onCodeRef = useRef(onCode);
  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };

    async function start() {
      try {
        const [camera, reader] = await Promise.all([tools.openCamera(), tools.barcodeReader()]);
        stream = camera;
        if (stopped) {
          stop();
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = camera;
          await playQuietly(video);
        }
        setState('on');
        const look = async () => {
          const code = video ? await reader.read(video).catch(() => undefined) : undefined;
          if (stopped) {
            return;
          }
          if (code) {
            stop();
            navigator.vibrate?.(VIBRATION_MS);
            onCodeRef.current(code);
          } else {
            timer = setTimeout(() => void look(), READ_EVERY_MS);
          }
        };
        void look();
      } catch {
        if (!stopped) {
          setState('off');
        }
      }
    }

    void start();
    return stop;
  }, [tools]);

  return { videoRef, state };
}

/** iOS may refuse to autoplay; the frames still reach the reader once the stream runs. */
async function playQuietly(video: HTMLVideoElement) {
  try {
    await video.play();
  } catch {
    // The reader also works on a paused first frame; nothing to tell the user.
  }
}
