import { useTranslation } from 'react-i18next';
import { licenceUrl } from '../howto/credit';
import { allPictures, type Picture } from '../howto/howtoCatalogue';

/** MED-4: one line per exercise with its picture files, author, licence (linked) and the source of each file. */
export function ExercisePictureCredits() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="exercise-pictures-title" className="flex flex-col gap-3">
      <h2 id="exercise-pictures-title" className="font-display text-xl font-bold">
        {t('sources.pictures.title')}
      </h2>
      <p className="text-[15px]">{t('sources.pictures.intro')}</p>
      <ul className="flex flex-col gap-2">
        {allPictures().map(([exerciseId, pictures]) => (
          <PictureLine key={exerciseId} pictures={pictures} />
        ))}
      </ul>
    </section>
  );
}

function PictureLine({ pictures }: { pictures: Picture[] }) {
  const { t } = useTranslation();
  const licences = [...new Set(pictures.map((picture) => picture.licence))];
  const authors = [...new Set(pictures.map((picture) => picture.author))].join(', ');
  return (
    <li className="flex flex-col gap-1 rounded-card bg-surface px-4 py-3 text-sm">
      <span className="font-semibold break-all">{pictures.map((picture) => picture.file).join(', ')}</span>
      <span className="flex flex-wrap gap-x-3 gap-y-1">
        <span>{authors}</span>
        {licences.map((licence) => (
          <LicenceLink key={licence} licence={licence} />
        ))}
        {pictures.map((picture, index) => (
          <a key={picture.file} href={picture.source} target="_blank" rel="noopener noreferrer" className="text-link underline">
            {t('sources.pictures.source', { number: index + 1 })}
          </a>
        ))}
      </span>
    </li>
  );
}

function LicenceLink({ licence }: { licence: string }) {
  const url = licenceUrl(licence);
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-link underline">
      {licence}
    </a>
  ) : (
    <span>{licence}</span>
  );
}
