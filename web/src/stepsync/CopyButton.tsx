import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';

interface CopyButtonProps {
  text: string;
  label: string;
  copy: (text: string) => Promise<void>;
}

/** SYNC-14a, UI-12: copies a text and says "Copied" for a moment. */
export function CopyButton({ text, label, copy }: CopyButtonProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  async function copyText() {
    await copy(text);
    setCopied(true);
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant="secondary" className="min-h-11 px-4 text-sm" onClick={() => void copyText()}>
        {label}
      </Button>
      <span role="status" className="text-sm font-semibold text-muted">
        {copied ? t('stepSync.dialog.copied') : ''}
      </span>
    </div>
  );
}
