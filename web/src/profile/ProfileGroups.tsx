import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProfileAnswers } from '../api/types';
import { savedCardTime } from '../dinner/dinnerCardRules';
import { languageOf } from '../i18n/useLanguage';
import { useInstallOption } from '../pwa/PwaContext';
import { NextIcon } from '../shell/icons';
import type { StepSyncKeyApi } from '../stepsync/StepSyncCard';
import { useAppearance } from '../theme/AppearanceContext';
import { formatNumber } from '../ui/numbers';
import { ANSWERS_PAGES, PAGE_TITLES, type AnswersPage, type ProfilePage } from './profilePages';

interface ProfileGroupsProps {
  answers: ProfileAnswers;
  email: string;
  api: StepSyncKeyApi;
  /** The page just left, whose row gets the focus back (A11Y-4). */
  cameFrom?: ProfilePage;
  onOpen: (page: ProfilePage) => void;
  onLogOut: () => void;
}

/** ORG-5a: three lists of rows, each with its current value where it has one. */
export function ProfileGroups({ answers, email, api, cameFrom, onOpen, onLogOut }: ProfileGroupsProps) {
  const { t, i18n } = useTranslation();
  const { appearance } = useAppearance();
  const installable = useInstallOption().kind !== 'none';
  const stepSyncOn = useStepSyncOn(api);
  const answerValue = useAnswerValues(answers);
  const row = (page: ProfilePage, value?: string) => <PageRow name={t(PAGE_TITLES[page])} value={value} focused={page === cameFrom} onOpen={() => onOpen(page)} />;

  return (
    <>
      <Group title={t('profile.groups.body')}>
        {ANSWERS_PAGES.map((page) => (
          <li key={page}>{row(page, answerValue[page])}</li>
        ))}
      </Group>
      <Group title={t('profile.groups.app')}>
        <li>{row('LANGUAGE', t(`language.names.${languageOf(i18n)}`))}</li>
        <li>{row('APPEARANCE', t(`theme.names.${appearance}`))}</li>
        <li>{row('STEP_SYNC', stepSyncOn === undefined ? undefined : t(stepSyncOn ? 'profile.rows.on' : 'profile.rows.off'))}</li>
        <li>{row('DINNER_TIME', t('profile.rows.dinnerFrom', { time: savedCardTime() }))}</li>
        {installable && <li>{row('INSTALL')}</li>}
      </Group>
      <Group title={t('profile.groups.account')}>
        <li className={ROW}>
          <span className="font-semibold">{t('profile.rows.email')}</span>
          <span className="min-w-0 text-right text-sm break-words text-muted">{email}</span>
        </li>
        <li>{row('DOWNLOAD')}</li>
        <li>{row('LEGAL')}</li>
        <li>
          <button type="button" onClick={onLogOut} className={ROW}>
            <span className="font-semibold">{t('profile.logOut')}</span>
          </button>
        </li>
        <li>{row('DELETE')}</li>
      </Group>
    </>
  );
}

const ROW = 'flex min-h-13 w-full items-center justify-between gap-3 py-2 text-left text-[15px]';

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="px-1.5 font-display text-[17px] font-bold">
        {title}
      </h2>
      <ul className="flex flex-col divide-y divide-line rounded-card bg-surface px-5 py-1">{children}</ul>
    </section>
  );
}

interface PageRowProps {
  name: string;
  value?: string;
  focused: boolean;
  onOpen: () => void;
}

function PageRow({ name, value, focused, onOpen }: PageRowProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focused) {
      ref.current?.focus();
    }
  }, [focused]);
  return (
    <button ref={ref} type="button" onClick={onOpen} className={ROW}>
      <span className="font-semibold">{name}</span>{' '}
      <span className="flex min-w-0 items-center gap-2 text-right text-sm text-muted">
        {value}
        <NextIcon />
      </span>
    </button>
  );
}

function useAnswerValues({ goal, body, food, training }: ProfileAnswers): Partial<Record<AnswersPage, string>> {
  const { t, i18n } = useTranslation();
  const kg = (value: number) => t('profile.rows.goal', { kg: formatNumber(value, i18n.language) });
  return {
    GOAL: goal && kg(goal.goalWeightKg),
    BODY: body && kg(body.weightKg),
    FOOD: food && t(`onboarding.food.${food.carbStyle}`),
    TRAINING: training && t('profile.rows.training', { days: training.daysPerWeek }),
  };
}

/** ORG-5c: undefined until it is known, and when it can't be loaded. */
function useStepSyncOn(api: StepSyncKeyApi): boolean | undefined {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    let active = true;
    void api
      .getStepSyncKey()
      .then((status) => active && setOn(status.exists))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api]);
  return on;
}
