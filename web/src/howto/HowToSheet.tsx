import { useTranslation } from 'react-i18next';
import type { MuscleGroup } from '../api/gymTypes';
import { Sheet } from '../meals/Sheet';
import { SOURCES_PATH } from '../sources/sourcesPath';
import { exerciseName } from '../workout/gymText';
import { creditParts } from './credit';
import { cuesFor, picturesFor, type Cue, type Picture } from './howtoCatalogue';
import { mediaUrl } from './mediaAddress';

/** What the sheet needs of an exercise; planned exercises, swap options and draft exercises all have it. */
export interface HowToExercise {
  exerciseId: string;
  nameEn: string;
  nameSr: string;
  primaryMuscle?: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
}

interface HowToSheetProps {
  exercise: HowToExercise;
  onClose: () => void;
}

/** HOW-2: the pictures (MED-7), the numbered cues, the muscles it works (HOW-2a) and the credit line (MED-4a). */
export function HowToSheet({ exercise, onClose }: HowToSheetProps) {
  const { t, i18n } = useTranslation();
  const name = exerciseName(exercise, i18n.language);
  const pictures = picturesFor(exercise.exerciseId);
  return (
    <Sheet title={t('howTo.title', { name })} layout="popup" onClose={onClose}>
      {pictures.length > 0 && <Pictures pictures={pictures} name={name} />}
      <Cues cues={cuesFor(exercise.exerciseId)} />
      <Muscles exercise={exercise} />
      {pictures.length > 0 && <PictureCredit pictures={pictures} />}
    </Sheet>
  );
}

function inLanguage(cue: Cue, language: string): string {
  return language.startsWith('sr') ? cue.sr : cue.en;
}

function Pictures({ pictures, name }: { pictures: Picture[]; name: string }) {
  const { t, i18n } = useTranslation();
  const note = pictures[0]?.note;
  return (
    <div className="flex flex-col gap-2">
      <div className={`grid gap-2 ${pictures.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {pictures.map((picture, index) => (
          <img
            key={picture.file}
            src={mediaUrl(picture.file)}
            alt={t('howTo.pictureAlt', { name, number: index + 1, count: pictures.length })}
            loading="lazy"
            decoding="async"
            className="aspect-square w-full rounded-control bg-white object-contain p-2"
          />
        ))}
      </div>
      {note && <p className="text-sm text-muted">{inLanguage(note, i18n.language)}</p>}
    </div>
  );
}

function Cues({ cues }: { cues: Cue[] }) {
  const { t, i18n } = useTranslation();
  return (
    <ol aria-label={t('howTo.steps')} className="flex flex-col gap-2.5">
      {cues.map((cue, index) => (
        <li key={cue.en} className="flex items-start gap-3 text-[15px] leading-snug">
          <span aria-hidden="true" className="flex size-6.5 shrink-0 items-center justify-center rounded-pill bg-accent font-display text-[13px] font-bold text-accent-ink">
            {index + 1}
          </span>
          <span>{inLanguage(cue, i18n.language)}</span>
        </li>
      ))}
    </ol>
  );
}

function Muscles({ exercise }: { exercise: HowToExercise }) {
  const { t } = useTranslation();
  const { primaryMuscle, secondaryMuscles = [] } = exercise;
  if (!primaryMuscle) {
    return null;
  }
  const chip = 'rounded-pill px-2.5 py-1 text-[13px] font-semibold first-letter:uppercase';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span id="how-to-works" className="mr-1 text-[13px] text-muted">
        {t('howTo.works')}
      </span>
      <ul aria-labelledby="how-to-works" className="flex flex-wrap gap-1.5">
        <li className={`${chip} bg-ink text-bg`}>
          {t(`gym.muscle.${primaryMuscle}`)}
          <span className="sr-only"> {t('howTo.main')}</span>
        </li>
        {secondaryMuscles.map((muscle) => (
          <li key={muscle} className={`${chip} bg-surface-2`}>
            {t(`gym.muscle.${muscle}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PictureCredit({ pictures }: { pictures: Picture[] }) {
  const { t } = useTranslation();
  return (
    <p className="text-xs leading-snug text-muted">
      {t('howTo.credit', { ...creditParts(pictures) })}{' '}
      <a href={SOURCES_PATH} className="font-semibold text-link underline">
        {t('sources.title')}
      </a>
    </p>
  );
}
