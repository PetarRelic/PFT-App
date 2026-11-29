import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';

interface DeleteAccountProps {
  email: string;
  onDelete: (typedEmail: string) => Promise<void>;
}

function normalise(email: string) {
  return email.trim().toLowerCase();
}

/** ACC-03: deleting needs the account's email typed in; until then the button stays disabled (ACC-03b). */
export function DeleteAccount({ email, onDelete }: DeleteAccountProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const matches = normalise(typed) === normalise(email);

  async function remove() {
    setBusy(true);
    setFailed(false);
    try {
      await onDelete(typed);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`${inputId}-title`} className="flex flex-col gap-3 rounded-card border-2 border-accent p-5">
      <h2 id={`${inputId}-title`} className="font-display text-xl font-bold">
        {t('profile.deleteTitle')}
      </h2>
      <p className="text-sm">{t('profile.deleteBody')}</p>
      <label htmlFor={inputId} className="text-[15px] font-semibold">
        {t('profile.deleteConfirm')}
      </label>
      <input
        id={inputId}
        type="email"
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        className="h-13 rounded-control border border-line bg-surface-2 px-4 text-base text-ink"
      />
      {failed && (
        <p role="alert" className="text-sm font-medium text-link">
          {t('common.unknownError')}
        </p>
      )}
      <Button variant="danger" disabled={!matches || busy} onClick={() => void remove()}>
        {t('profile.delete')}
      </Button>
    </section>
  );
}
