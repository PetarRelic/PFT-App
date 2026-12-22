import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { renderWithI18n } from '../test/renderWithI18n';
import { QuickSleep } from './QuickSleep';

async function renderCard(overrides: Partial<Parameters<typeof QuickSleep>[0]> = {}) {
  const props = {
    today: '2026-12-01',
    change: vi.fn(async (date: string) => ({ date })),
    onSaved: vi.fn(),
    ...overrides,
  };
  await renderWithI18n(<QuickSleep {...props} />);
  return props;
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('QuickSleep', () => {
  it("SLP-02a, LOG-6: saves last night's hours and quality for today, and only those", async () => {
    const { change, onSaved } = await renderCard();

    await userEvent.type(screen.getByLabelText('Hours slept'), '7,5');
    await userEvent.click(screen.getByRole('button', { name: '5, very good' }));
    await save();

    expect(change).toHaveBeenCalledWith('2026-12-01', { sleepHours: 7.5, sleepQuality: 5 });
    expect(onSaved).toHaveBeenCalled();
  });

  it('SLP-01a: one of the two is enough', async () => {
    const { change } = await renderCard();

    await userEvent.click(screen.getByRole('button', { name: '1, very bad' }));
    await save();

    expect(change).toHaveBeenCalledWith('2026-12-01', { sleepQuality: 1 });
  });

  it('LOG-1: with nothing entered it asks for a value and sends nothing', async () => {
    const { change } = await renderCard();

    await save();

    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least one value.');
    expect(change).not.toHaveBeenCalled();
  });

  it('SLP-01d: hours out of range show the allowed range and the card stays', async () => {
    const change = vi.fn(async () => {
      throw new ApiError(422, 'LOG_INVALID', [{ rule: 'OUT_OF_RANGE', field: 'sleepHours', min: 0, max: 16 }]);
    });
    const { onSaved } = await renderCard({ change });

    await userEvent.type(screen.getByLabelText('Hours slept'), '20');
    await save();

    expect(await screen.findByText('Enter 0 to 16.')).toBeInTheDocument();
    expect(screen.getByLabelText('Hours slept')).toHaveAttribute('aria-invalid', 'true');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
