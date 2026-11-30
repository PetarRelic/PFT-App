import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import { DisclaimerText } from '../disclaimer/Disclaimer';
import { Button } from '../ui/Button';
import { FieldMessage } from '../ui/fields';

type Mode = 'signUp' | 'logIn';

interface AuthScreenProps {
  signUp: (email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
}

const inputClass =
  'h-13 w-full rounded-control border border-line bg-surface-2 px-4 text-base text-ink';

/** ACC-01 sign up and ACC-02 log in, with the disclaimer linked from sign-up (PRF-06c). */
export function AuthScreen({ signUp, logIn }: AuthScreenProps) {
  const { t } = useTranslation();
  const emailId = useId();
  const passwordId = useId();
  const [mode, setMode] = useState<Mode>('signUp');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await (mode === 'signUp' ? signUp : logIn)(email, password);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure : new ApiError(0, 'UNKNOWN'));
      setBusy(false);
    }
  }

  const emailError = error?.errors.find((item) => item.field === 'email') ? t('auth.errors.emailFormat') : undefined;
  const lengthError = error?.errors.find((item) => item.field === 'password');
  const passwordError = lengthError ? t('auth.errors.passwordLength', { min: lengthError.min, max: lengthError.max }) : undefined;
  const generalError = error && !emailError && !passwordError ? generalMessage(error, t) : undefined;

  return (
    <section className="flex flex-col gap-6" aria-labelledby="auth-title">
      <div className="flex flex-col gap-2">
        <h1 id="auth-title" className="font-display text-4xl leading-tight font-bold tracking-tight">
          {t('auth.headline')}
        </h1>
        <p className="text-base text-muted">{t('auth.body')}</p>
      </div>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-pill bg-surface-2 p-1">
        {(['signUp', 'logIn'] as const).map((item) => (
          <button
            key={item}
            role="tab"
            type="button"
            aria-selected={mode === item}
            onClick={() => {
              setMode(item);
              setError(undefined);
            }}
            className="min-h-11 rounded-pill text-sm font-semibold aria-selected:bg-surface aria-selected:shadow-sm"
          >
            {t(`auth.${item}Tab`)}
          </button>
        ))}
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={emailId} className="text-[15px] font-semibold">
            {t('auth.email')}
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailError ? true : undefined}
            className={inputClass}
          />
          <FieldMessage id={`${emailId}-message`} message={emailError} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={passwordId} className="text-[15px] font-semibold">
            {t('auth.password')}
          </label>
          <input
            id={passwordId}
            type="password"
            autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={passwordError ? true : undefined}
            className={inputClass}
          />
          {mode === 'signUp' && !passwordError && <span className="text-sm text-muted">{t('auth.passwordHint')}</span>}
          <FieldMessage id={`${passwordId}-message`} message={passwordError} />
        </div>
        {generalError && (
          <p role="alert" className="rounded-control bg-surface px-4 py-3 text-sm font-medium text-link">
            {generalError}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {t(mode === 'signUp' ? 'auth.signUp' : 'auth.logIn')}
        </Button>
        {mode === 'signUp' && (
          <p className="text-sm text-muted">
            {t('auth.acceptNotice')}{' '}
            <button type="button" className="font-semibold text-link underline" onClick={() => setShowDisclaimer(!showDisclaimer)}>
              {t('auth.disclaimerLink')}
            </button>{' '}
            {t('auth.andThe')}{' '}
            <a href="/privacy" className="font-semibold text-link underline">
              {t('auth.privacyLink')}
            </a>
            .
          </p>
        )}
      </form>
      {showDisclaimer && <DisclaimerText />}
    </section>
  );
}

function generalMessage(error: ApiError, t: (key: string) => string): string {
  switch (error.code) {
    case 'EMAIL_TAKEN':
    case 'BAD_CREDENTIALS':
    case 'TOO_MANY_ATTEMPTS':
      return t(`auth.errors.${error.code}`);
    case 'NETWORK':
      return t('common.networkError');
    default:
      return t('common.unknownError');
  }
}
