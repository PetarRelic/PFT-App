import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { AiDraft } from '../api/aiFoodLogTypes';
import { Button } from '../ui/Button';
import { aiFoodProblemOf, type AiFoodProblem } from './aiFoodProblem';
import { CouldNotWorkOut } from './CouldNotWorkOut';
import { ProblemText } from './ProblemText';

const MAX_TEXT_LENGTH = 300;

interface DescribeMealProps {
  /** AIL-2: kept by the screen, so it is still here after the sheet was closed. */
  text: string;
  onTextChange: (text: string) => void;
  draftFrom: (text: string) => Promise<AiDraft>;
  onDraft: (draft: AiDraft) => void;
}

/** AIL-1, AIL-8, AIL-9: what I ate in my own words, and Calculate to get a draft. */
export function DescribeMeal({ text, onTextChange, draftFrom, onDraft }: DescribeMealProps) {
  const { t } = useTranslation();
  const id = useId();
  const open = useOpenRef();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AiFoodProblem>();
  const [empty, setEmpty] = useState<AiDraft>();

  async function calculate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(undefined);
    setEmpty(undefined);
    try {
      const draft = await draftFrom(text.trim());
      if (!open.current) {
        return;
      }
      if (draft.rows.length > 0) {
        onDraft(draft);
      } else {
        setEmpty(draft);
      }
    } catch (error) {
      setProblem(aiFoodProblemOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void calculate(event)} className="flex flex-col gap-2 rounded-card bg-surface p-4">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {t('aiFood.describe')}
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={MAX_TEXT_LENGTH}
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        placeholder={t('aiFood.placeholder')}
        aria-describedby={`${id}-hint`}
        className="rounded-control border border-line bg-bg px-4 py-3 text-base"
      />
      <p id={`${id}-hint`} className="text-xs text-muted">
        {t('aiFood.hint')}
      </p>
      <Button type="submit" disabled={busy || text.trim() === ''}>
        {t(busy ? 'aiFood.calculating' : 'aiFood.calculate')}
      </Button>
      <ProblemText problem={problem} />
      {empty && (
        <div role="status">
          {empty.couldNotWorkOut.length === 0 && <p className="text-sm font-semibold text-link">{t('aiFood.noFood')}</p>}
          <CouldNotWorkOut names={empty.couldNotWorkOut} />
        </div>
      )}
    </form>
  );
}

/** AIL-2: false once the sheet is closed, so an answer that comes later is dropped. */
function useOpenRef() {
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  return open;
}
