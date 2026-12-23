import { useTranslation } from 'react-i18next';
import { DisclaimerText } from '../disclaimer/Disclaimer';
import { NextIcon } from '../shell/icons';
import { SOURCES_PATH } from '../sources/sourcesPath';

/** ORG-5e: the privacy notice (PRIV-02b), the sources and licences (SRC-1) and the disclaimer (PRF-06c). */
export function LegalPage() {
  const { t } = useTranslation();
  const links = [
    { href: '/privacy', text: t('profile.yourData.privacyLink') },
    { href: SOURCES_PATH, text: t('profile.yourData.sourcesLink') },
  ];
  return (
    <>
      <ul className="flex flex-col divide-y divide-line rounded-card bg-surface px-5 py-1">
        {links.map(({ href, text }) => (
          <li key={href}>
            <a href={href} className="flex min-h-13 items-center justify-between gap-3 text-[15px] font-semibold">
              {text}
              <span className="text-muted">
                <NextIcon />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <DisclaimerText />
    </>
  );
}
