import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PftApi } from '../api/apiClient';
import type { ProfileAnswers, Targets } from '../api/types';
import { DinnerTimeSetting } from '../dinner/DinnerTimeSetting';
import { InstallApp } from '../pwa/PwaControls';
import { Brand } from '../shell/Brand';
import { StepSyncCard } from '../stepsync/StepSyncCard';
import { TargetsCard } from '../today/TargetsCard';
import { PageHeader } from '../ui/PageHeader';
import { SubPage } from '../ui/SubPage';
import { AnswersForm } from './AnswersForm';
import { AppearanceSetting } from './AppearanceSetting';
import { DeleteAccount } from './DeleteAccount';
import { LanguageSetting } from './LanguageSetting';
import { LegalPage } from './LegalPage';
import { ProfileGroups } from './ProfileGroups';
import { isAnswersPage, PAGE_TITLES, type ProfilePage } from './profilePages';
import { SavedNote } from './SavedNote';
import { YourData } from './YourData';

interface ProfileScreenProps {
  api: PftApi;
  email: string;
  disclaimerVersion: number;
  /** ORG-7a: back to the tab that Profile was opened from. */
  onClose: () => void;
  onLogOut: () => void;
  onDeleted: () => void;
}

/**
 * ORG-5: my targets, then three groups of rows that each open their own page. PRF-05: every answer can be changed;
 * a save works the targets out again (PRF-05b).
 */
export function ProfileScreen({ api, email, disclaimerVersion, onClose, onLogOut, onDeleted }: ProfileScreenProps) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<ProfileAnswers>();
  const [targets, setTargets] = useState<Targets>();
  const [savedKcal, setSavedKcal] = useState<number>();
  const [page, setPage] = useState<ProfilePage>();
  const [cameFrom, setCameFrom] = useState<ProfilePage>();

  useEffect(() => {
    let active = true;
    void api.getProfile().then((loaded) => active && setAnswers(loaded));
    void api
      .getTargets()
      .then((loaded) => active && setTargets(loaded))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api]);

  function open(next: ProfilePage) {
    setSavedKcal(undefined);
    setPage(next);
  }

  function close() {
    setCameFrom(page);
    setPage(undefined);
  }

  async function saved(save: Promise<ProfileAnswers>) {
    setAnswers(await save);
    setCameFrom(undefined);
    setPage(undefined);
    const updated = await api.getTargets();
    setTargets(updated);
    setSavedKcal(updated.targetKcal);
  }

  async function deleteAccount(typedEmail: string) {
    await api.deleteAccount(typedEmail);
    onDeleted();
  }

  if (page && answers) {
    return (
      <SubPage key={page} title={t(PAGE_TITLES[page])} onBack={close}>
        {isAnswersPage(page) && <AnswersForm page={page} api={api} answers={answers} disclaimerVersion={disclaimerVersion} onSave={saved} />}
        {page === 'LANGUAGE' && <LanguageSetting />}
        {page === 'APPEARANCE' && <AppearanceSetting />}
        {page === 'STEP_SYNC' && <StepSyncCard api={api} />}
        {page === 'DINNER_TIME' && <DinnerTimeSetting />}
        {page === 'INSTALL' && <InstallApp />}
        {page === 'DOWNLOAD' && <YourData exportMyData={api.exportMyData} />}
        {page === 'LEGAL' && <LegalPage />}
        {page === 'DELETE' && <DeleteAccount email={email} onDelete={deleteAccount} />}
      </SubPage>
    );
  }
  return (
    <section className="flex flex-col gap-5" aria-labelledby="profile-title">
      <PageHeader id="profile-title" title={t('profile.title')} onBack={onClose} />
      {!answers && <p className="text-muted">{t('common.loading')}</p>}
      {savedKcal !== undefined && <SavedNote kcal={savedKcal} />}
      {answers && targets && (
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-bold">{t('profile.targets')}</h2>
          <TargetsCard targets={targets} trainingDays={answers.training?.daysPerWeek} />
        </div>
      )}
      {answers && <ProfileGroups answers={answers} email={email} api={api} cameFrom={cameFrom} onOpen={open} onLogOut={onLogOut} />}
      <div className="flex justify-center py-3">
        <Brand />
      </div>
    </section>
  );
}
