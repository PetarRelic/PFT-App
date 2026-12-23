import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { restStore } from './restStore';

/** TMR-9, ORG-8b: Training settings: the rest timer settings, saved on this phone like the dinner card time. */
export function WorkoutSettings() {
  const { t } = useTranslation();
  const [soundOn, setSoundOn] = useState(restStore.soundOn);
  const [screenOn, setScreenOn] = useState(restStore.keepScreenOn);
  const [reset, setReset] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <Switch
        label={t('gym.rest.settings.sound')}
        checked={soundOn}
        onChange={(on) => {
          restStore.setSoundOn(on);
          setSoundOn(on);
        }}
      />
      <Switch
        label={t('gym.rest.settings.screen')}
        checked={screenOn}
        onChange={(on) => {
          restStore.setKeepScreenOn(on);
          setScreenOn(on);
        }}
      />
      <button
        type="button"
        onClick={() => {
          restStore.resetRests();
          setReset(true);
        }}
        className="mt-1 min-h-12 self-start rounded-pill border border-line px-4 text-sm font-semibold"
      >
        {t('gym.rest.settings.reset')}
      </button>
      {reset && (
        <p role="status" className="text-sm text-muted">
          {t('gym.rest.settings.resetDone')}
        </p>
      )}
    </div>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3 font-semibold">
      {label}
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-6 flex-none accent-accent" />
    </label>
  );
}
