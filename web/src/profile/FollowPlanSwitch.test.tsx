import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { weekPlan } from '../workout/gymFixtures';
import { FollowPlanSwitch } from './FollowPlanSwitch';

describe('FollowPlanSwitch', () => {
  it('GYM-07g: is on by default and switches the plan off', async () => {
    const setFollowPlan = vi.fn(async (followPlan: boolean) => weekPlan({ followPlan }));
    renderWithI18n(<FollowPlanSwitch loadWeek={async () => weekPlan()} setFollowPlan={setFollowPlan} />);

    const toggle = await screen.findByRole('switch', { name: "Follow the app's gym plan" });
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);

    expect(setFollowPlan).toHaveBeenCalledWith(false);
    expect(toggle).not.toBeChecked();
  });

  it('GYM-07g: switches it back on', async () => {
    const setFollowPlan = vi.fn(async (followPlan: boolean) => weekPlan({ followPlan }));
    renderWithI18n(<FollowPlanSwitch loadWeek={async () => weekPlan({ followPlan: false })} setFollowPlan={setFollowPlan} />);

    await userEvent.click(await screen.findByRole('switch', { name: "Follow the app's gym plan" }));

    expect(setFollowPlan).toHaveBeenCalledWith(true);
  });
});
