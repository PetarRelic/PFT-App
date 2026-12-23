import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../../test/renderWithI18n';
import { restStore } from './restStore';
import { WorkoutSettings } from './WorkoutSettings';

describe('TMR-9, ORG-8b: Training settings: the workout settings on this phone', () => {
  beforeEach(() => localStorage.clear());

  it('TMR-3, TMR-5: sound and keep screen on start on and can be turned off', async () => {
    await renderWithI18n(<WorkoutSettings />);

    const sound = screen.getByRole('switch', { name: 'Sound at end of rest' });
    const screenOn = screen.getByRole('switch', { name: 'Keep screen on during workouts' });
    expect(sound).toBeChecked();
    expect(screenOn).toBeChecked();

    await userEvent.click(sound);
    await userEvent.click(screenOn);

    expect(restStore.soundOn()).toBe(false);
    expect(restStore.keepScreenOn()).toBe(false);
  });

  it('TMR-2a: Reset rest times forgets the changed rests and says so', async () => {
    restStore.rememberRest('barbell-bench-press', 150);
    await renderWithI18n(<WorkoutSettings />);

    await userEvent.click(screen.getByRole('button', { name: 'Reset rest times' }));

    expect(restStore.rememberedRests()).toEqual({});
    expect(screen.getByRole('status')).toHaveTextContent('Rest times are back to the plan.');
  });
});
