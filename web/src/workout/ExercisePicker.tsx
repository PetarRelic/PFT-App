import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ExerciseItem, OwnExerciseRequest } from '../api/gymTypes';
import { exerciseName } from './gymText';

const MAX_RESULTS = 20;
const MAX_NAME_LENGTH = 60;

interface ExercisePickerProps {
  listExercises: () => Promise<ExerciseItem[]>;
  createOwnExercise: (exercise: OwnExerciseRequest) => Promise<ExerciseItem>;
  onPick: (item: ExerciseItem) => void;
  onCancel: () => void;
}

/** GYM-07b, GYM-07c: search the catalogue and my own exercises in my language, or add a new own exercise. */
export function ExercisePicker({ listExercises, createOwnExercise, onPick, onCancel }: ExercisePickerProps) {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<ExerciseItem[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [bodyweight, setBodyweight] = useState(false);

  useEffect(() => {
    let active = true;
    listExercises().then(
      (loaded) => active && setItems(loaded),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [listExercises]);

  const name = query.trim();
  const matches = (items ?? []).filter((item) => searchable(exerciseName(item, i18n.language)).includes(searchable(name)));
  const exactMatch = matches.some((item) => searchable(exerciseName(item, i18n.language)) === searchable(name));

  async function addOwn() {
    try {
      onPick(await createOwnExercise({ name, bodyweight }));
    } catch {
      setFailed(true);
    }
  }

  return (
    <section aria-label={t('gym.workout.addExercise')} className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <input
        type="search"
        aria-label={t('gym.workout.search')}
        placeholder={t('gym.workout.search')}
        value={query}
        maxLength={MAX_NAME_LENGTH}
        autoFocus
        onChange={(event) => setQuery(event.target.value)}
        className="h-12 rounded-control bg-surface-2 px-4 text-base"
      />
      {failed && <p className="text-sm text-link">{t('common.networkError')}</p>}
      {!items && !failed && <p className="text-sm text-muted">{t('common.loading')}</p>}
      <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto">
        {matches.slice(0, MAX_RESULTS).map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onPick(item)} className="min-h-11 w-full rounded-control px-3 text-left font-semibold hover:bg-surface-2">
              {exerciseName(item, i18n.language)}
            </button>
          </li>
        ))}
      </ul>
      {name !== '' && !exactMatch && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" checked={bodyweight} onChange={(event) => setBodyweight(event.target.checked)} className="size-5 accent-accent" />
            {t('gym.workout.ownBodyweight')}
          </label>
          <button type="button" onClick={() => void addOwn()} className="min-h-11 rounded-pill bg-accent px-4 text-sm font-semibold text-accent-ink">
            {t('gym.workout.addOwn', { name })}
          </button>
        </div>
      )}
      <button type="button" onClick={onCancel} className="min-h-11 self-start rounded-pill border border-line px-4 text-sm font-semibold">
        {t('common.cancel')}
      </button>
    </section>
  );
}

/** "Čučanj" is found by typing "cucanj": case and accents do not matter. */
function searchable(text: string): string {
  return text.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'dj');
}
