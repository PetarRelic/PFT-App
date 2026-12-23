import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { progress } from '../progress/progressFixtures';
import { renderWithI18n } from '../test/renderWithI18n';
import { MorningCard } from './MorningCard';

async function renderCard(overrides: Partial<Parameters<typeof MorningCard>[0]> = {}) {
  const props = {
    progress: progress({ days: [], latestWeightKg: 95.4 }),
    change: vi.fn(async (date: string) => ({ date })),
    onSaved: vi.fn(),
    onTyping: vi.fn(),
    ...overrides,
  };
  await renderWithI18n(<MorningCard {...props} />);
  return props;
}

const hours = () => screen.getByLabelText('Hours slept');
const weight = () => screen.getByLabelText('Morning weight');
const saveButton = () => screen.getByRole('button', { name: 'Save' });

describe('MorningCard', () => {
  it('ORG-1b, LOG-6: saves sleep and weight in one request, and only those, so waist and steps stay', async () => {
    const { change, onSaved } = await renderCard();

    await userEvent.type(hours(), '7,5');
    await userEvent.type(weight(), '92,4');
    await userEvent.click(screen.getByRole('button', { name: '4, good' }));
    await userEvent.click(saveButton());

    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith('2026-12-01', { sleepHours: 7.5, weightKg: 92.4, sleepQuality: 4 });
    expect(onSaved).toHaveBeenCalled();
  });

  it('ORG-1b: one value is enough, and with nothing filled in Save is disabled', async () => {
    const { change } = await renderCard();
    expect(saveButton()).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: '1, very bad' }));
    await userEvent.click(saveButton());

    expect(change).toHaveBeenCalledWith('2026-12-01', { sleepQuality: 1 });
  });

  it('ORG-1b, SLP-01d: saves nothing and shows the error when one value is out of range', async () => {
    const change = vi.fn(async () => {
      throw new ApiError(422, 'LOG_INVALID', [{ rule: 'OUT_OF_RANGE', field: 'sleepHours', min: 0, max: 16 }]);
    });
    const { onSaved } = await renderCard({ change });

    await userEvent.type(hours(), '20');
    await userEvent.type(weight(), '92');
    await userEvent.click(saveButton());

    expect(await screen.findByText('Enter 0 to 16.')).toBeInTheDocument();
    expect(hours()).toHaveAttribute('aria-invalid', 'true');
    expect(weight()).not.toHaveAttribute('aria-invalid');
    expect(weight()).toHaveValue('92');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('ORG-1b: a text that is no number is not sent and says so at its field', async () => {
    const { change } = await renderCard();

    await userEvent.type(hours(), '7');
    await userEvent.type(weight(), '92.4.1');
    await userEvent.click(saveButton());

    expect(screen.getByText('Enter a number, like 7.5.')).toBeInTheDocument();
    expect(weight()).toHaveAttribute('aria-invalid', 'true');
    expect(change).not.toHaveBeenCalled();
  });

  it('HOME-01f: the latest weight is the placeholder', async () => {
    await renderCard();

    expect(weight()).toHaveValue('');
    expect(weight()).toHaveAttribute('placeholder', '95.4');
  });

  it('ORG-1e: says when something is being typed', async () => {
    const { onTyping } = await renderCard();

    await userEvent.type(hours(), '7');

    expect(onTyping).toHaveBeenLastCalledWith(true);
  });
});
