import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { renderWithI18n } from '../test/renderWithI18n';
import { LogForm } from './LogForm';
import { progress } from './progressFixtures';

async function setUp(overrides: Partial<Parameters<typeof LogForm>[0]> = {}) {
  const props = {
    today: '2026-12-01',
    days: progress().days,
    latestWeightKg: 95.0,
    save: vi.fn(async (date: string) => ({ date })),
    remove: vi.fn(async () => undefined),
    onDone: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };
  await renderWithI18n(<LogForm {...props} />);
  return props;
}

describe('LogForm', () => {
  it('UI-2: starts on a new day with the latest weight, and saves only the values entered', async () => {
    const { save, onDone } = await setUp({ days: [] });

    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-01');
    expect(screen.getByLabelText('Weight')).toHaveValue('95');
    await userEvent.clear(screen.getByLabelText('Weight'));
    await userEvent.type(screen.getByLabelText('Weight'), '94,6');
    await userEvent.type(screen.getByLabelText('Steps'), '8123');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save).toHaveBeenCalledWith('2026-12-01', { weightKg: 94.6, steps: 8123 });
    expect(onDone).toHaveBeenCalled();
  });

  it('PROG-01b: offers today and the 30 days before', async () => {
    await setUp();

    expect(screen.getAllByRole('option')).toHaveLength(31);
  });

  it('PROG-01c: a day with an entry starts with its values and can be deleted', async () => {
    const { remove, onDone } = await setUp();

    expect(screen.getByLabelText('Weight')).toHaveValue('95');
    expect(screen.getByLabelText('Steps')).toHaveValue('6500');
    await userEvent.selectOptions(screen.getByLabelText('Date'), '2026-11-30');
    expect(screen.getByLabelText('Waist')).toHaveValue('100');
    await userEvent.click(screen.getByRole('button', { name: 'Delete this day' }));

    expect(remove).toHaveBeenCalledWith('2026-11-30');
    expect(onDone).toHaveBeenCalled();
  });

  it('PROG-01d: shows the allowed range from the server at the field', async () => {
    const save = vi.fn(async () => {
      throw new ApiError(422, 'LOG_INVALID', [{ rule: 'OUT_OF_RANGE', field: 'weightKg', min: 35, max: 300 }]);
    });
    const { onDone } = await setUp({ save, days: [] });

    await userEvent.clear(screen.getByLabelText('Weight'));
    await userEvent.type(screen.getByLabelText('Weight'), '400');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter 35 to 300.')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('LOG-1: with nothing entered it asks for a value and sends nothing', async () => {
    const { save } = await setUp({ days: [], latestWeightKg: undefined });

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Enter at least one value.')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it('PROG-05b: explains how to measure the waist', async () => {
    await setUp();

    expect(screen.getByText(/at the navel/)).toBeInTheDocument();
  });

  it('SLP-01a: saves hours slept and quality with the day', async () => {
    const { save } = await setUp({ days: [], latestWeightKg: undefined });

    await userEvent.type(screen.getByLabelText('Hours slept'), '7,25');
    await userEvent.click(within(screen.getByRole('group', { name: 'Sleep quality' })).getByRole('button', { name: '4, good' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save).toHaveBeenCalledWith('2026-12-01', { sleepHours: 7.25, sleepQuality: 4 });
  });

  it('SLP-01b, SLP-01e: a logged night starts with its values; clearing them removes them', async () => {
    const { save } = await setUp({ days: [{ date: '2026-12-01', steps: 6500, sleepHours: 7.25, sleepQuality: 2 }] });
    const chosen = screen.getByRole('button', { name: '2, bad' });

    expect(screen.getByLabelText('Hours slept')).toHaveValue('7.25');
    expect(chosen).toHaveAttribute('aria-pressed', 'true');
    await userEvent.clear(screen.getByLabelText('Hours slept'));
    await userEvent.click(chosen);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save).toHaveBeenCalledWith('2026-12-01', { steps: 6500 });
  });

  it('SLP-01d: shows the allowed hours from the server at the field', async () => {
    const save = vi.fn(async () => {
      throw new ApiError(422, 'LOG_INVALID', [{ rule: 'OUT_OF_RANGE', field: 'sleepHours', min: 0, max: 16 }]);
    });
    await setUp({ save, days: [], latestWeightKg: undefined });

    await userEvent.type(screen.getByLabelText('Hours slept'), '20');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter 0 to 16.')).toBeInTheDocument();
    expect(screen.getByLabelText('Hours slept')).toHaveAttribute('aria-invalid', 'true');
  });
});
