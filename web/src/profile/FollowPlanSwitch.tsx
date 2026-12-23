import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WeekPlan } from '../api/gymTypes';

interface FollowPlanSwitchProps {
  loadWeek: () => Promise<WeekPlan>;
  setFollowPlan: (followPlan: boolean) => Promise<WeekPlan>;
}

/** GYM-07g, ORG-8b: Training settings: follow the app's gym plan, or only log own workouts. */
export function FollowPlanSwitch({ loadWeek, setFollowPlan }: FollowPlanSwitchProps) {
  const { t } = useTranslation();
  const [following, setFollowing] = useState<boolean>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void loadWeek()
      .then((plan) => active && setFollowing(plan.followPlan))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [loadWeek]);

  async function toggle() {
    setFailed(false);
    try {
      setFollowing((await setFollowPlan(!following)).followPlan);
    } catch {
      setFailed(true);
    }
  }

  if (following === undefined) {
    return null;
  }
  return (
    <div className="flex flex-col gap-1">
      <label className="flex min-h-12 items-center justify-between gap-3 font-semibold">
        {t('gym.follow.label')}
        <input type="checkbox" role="switch" checked={following} onChange={() => void toggle()} className="size-6 flex-none accent-accent" />
      </label>
      <p className="text-sm text-muted">{t('gym.follow.hint')}</p>
      {failed && <p className="text-sm font-semibold text-link">{t('common.unknownError')}</p>}
    </div>
  );
}
