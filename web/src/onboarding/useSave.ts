import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/ApiError';
import { fieldMessages, stopReasonOf, type FieldMessages, type StopReason } from './fieldErrors';

/**
 * Runs a save and turns its failure into what the form shows (ONB-1, ONB-2): field messages,
 * a general message, or a stop (PRF-01c, PRF-01d, PRF-06a).
 */
export function useSave<T>(onSave: (value: T) => Promise<void>, onStop?: (reason: StopReason) => void) {
  const { t, i18n } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<FieldMessages>({});
  const [general, setGeneral] = useState<string>();

  async function save(value: T) {
    setSaving(true);
    setGeneral(undefined);
    try {
      await onSave(value);
      setFields({});
    } catch (error) {
      const stop = error instanceof ApiError ? stopReasonOf(error) : undefined;
      if (stop && onStop) {
        onStop(stop);
      } else if (error instanceof ApiError && error.errors.some((fieldError) => fieldError.field)) {
        setFields(fieldMessages(error, t, i18n.language));
      } else {
        setGeneral(error instanceof ApiError && error.code === 'NETWORK' ? t('common.networkError') : t('common.unknownError'));
      }
    } finally {
      setSaving(false);
    }
  }

  return { save, saving, fields, general };
}
