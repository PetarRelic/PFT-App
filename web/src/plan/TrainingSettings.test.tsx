import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import type { TrainingChoice } from '../api/types';
import { answers, CAL_A_TARGETS, fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { TrainingSettings } from './TrainingSettings';

const TRAINING: TrainingChoice = { daysPerWeek: 3, sessionMinutes: 60, experience: 'BEGINNER', equipment: ['BARBELL', 'BENCH'] };

async function setUp(overrides: Parameters<typeof fakeApi>[0] = {}) {
  const api = fakeApi({ getProfile: vi.fn(async () => answers({ training: TRAINING })), ...overrides });
  const onBack = vi.fn();
  await renderWithI18n(<TrainingSettings api={api} onBack={onBack} />);
  await screen.findByRole('region', { name: 'My training days' });
  return { api, onBack };
}

const weekday = (name: string) => screen.getByRole('button', { name });
const save = () => screen.getByRole('button', { name: 'Save' });

describe('TrainingSettings', () => {
  it('ORG-8b: has every training setting on one page', async () => {
    await setUp();

    expect(screen.getByRole('heading', { level: 1, name: 'Training settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Session length/ })).toHaveTextContent('60 min');
    expect(screen.getByRole('button', { name: /^Experience/ })).toHaveTextContent('Beginner');
    expect(screen.getByRole('button', { name: /^Equipment in your gym/ })).toHaveTextContent('2');
    expect(screen.getByRole('switch', { name: 'Sound at end of rest' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Keep screen on during workouts' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset rest times' })).toBeInTheDocument();
    expect(await screen.findByRole('switch', { name: "Follow the app's gym plan" })).toBeInTheDocument();
  });

  it('ORG-8c: saves the number of days and the weekdays together', async () => {
    const { api } = await setUp();
    expect(weekday('Monday')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: '4' }));
    expect(save()).toBeDisabled();
    expect(screen.getByText('Choose 4 days, 3 chosen now.')).toBeInTheDocument();
    await userEvent.click(weekday('Saturday'));
    await userEvent.click(save());

    expect(api.saveTraining).toHaveBeenCalledWith({ ...TRAINING, daysPerWeek: 4, trainingDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY', 'SATURDAY'] });
  });

  it('ORG-8c, GYM-06b: a clash is shown with its days, and nothing is said to be saved', async () => {
    await setUp({
      saveTraining: vi.fn(async () =>
        Promise.reject(new ApiError(422, 'SCHEDULE_CONFLICT', [{ rule: 'TOO_MANY_DAYS_IN_A_ROW', field: 'trainingDays', days: ['MONDAY', 'TUESDAY', 'WEDNESDAY'] }])),
      ),
    });

    await userEvent.click(weekday('Friday'));
    await userEvent.click(weekday('Tuesday'));
    await userEvent.click(save());

    expect(await screen.findByText('Beginners lift at most 2 days in a row, and Monday, Tuesday, and Wednesday are in a row.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('ORG-8d: says the new calorie target after a change of training days', async () => {
    await setUp({ getTargets: vi.fn(async () => ({ ...CAL_A_TARGETS, targetKcal: 2290 })) });

    await userEvent.click(save());

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Your new daily target is 2,290 kcal.'));
  });

  it('PRF-03: session length, experience and equipment are changed in their rows and saved with the days', async () => {
    const { api } = await setUp();

    await userEvent.click(screen.getByRole('button', { name: /^Session length/ }));
    await userEvent.click(screen.getByRole('button', { name: '75 min' }));
    await userEvent.click(screen.getByRole('button', { name: /^Experience/ }));
    await userEvent.click(screen.getByRole('radio', { name: /Intermediate/ }));
    await userEvent.click(save());

    expect(api.saveTraining).toHaveBeenCalledWith(expect.objectContaining({ sessionMinutes: 75, experience: 'INTERMEDIATE', trainingDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'] }));
  });

  it('PRF-03: opens the row of a refused value and shows why', async () => {
    await setUp({ saveTraining: vi.fn(async () => Promise.reject(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'OUT_OF_RANGE', field: 'sessionMinutes', min: 30, max: 120 }]))) });

    await userEvent.click(save());

    const card = screen.getByRole('region', { name: 'My training days' });
    expect(await within(card).findByLabelText('Session length')).toHaveAttribute('aria-invalid', 'true');
  });
});
