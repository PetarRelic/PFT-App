import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { progress } from '../progress/progressFixtures';
import { renderWithI18n } from '../test/renderWithI18n';
import { QuickWeight } from './QuickWeight';

async function renderRow(overrides: Partial<Parameters<typeof QuickWeight>[0]> = {}) {
  const props = {
    progress: progress({ days: [] }),
    save: vi.fn(async (date: string, log: { weightKg?: number }) => ({ date, ...log })),
    onSaved: vi.fn(),
    onMore: vi.fn(),
    ...overrides,
  };
  await renderWithI18n(<QuickWeight {...props} />);
  return props;
}

describe('QuickWeight', () => {
  it("HOME-01f: saves today's weight only, so waist and steps stay", async () => {
    const { save, onSaved } = await renderRow();

    await userEvent.type(screen.getByLabelText('Morning weight'), '94,6');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save).toHaveBeenCalledWith('2026-12-01', { weightKg: 94.6 });
    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(onSaved).toHaveBeenCalled();
  });

  it("HOME-01f: starts with today's weight when it is logged", async () => {
    await renderRow({ progress: progress() });

    expect(screen.getByLabelText('Morning weight')).toHaveValue('95');
  });

  it('HOME-01f: without a weight today the latest weight is the placeholder', async () => {
    await renderRow({ progress: progress({ days: [], latestWeightKg: 95.4 }) });

    const field = screen.getByLabelText('Morning weight');
    expect(field).toHaveValue('');
    expect(field).toHaveAttribute('placeholder', '95.4');
  });

  it('HOME-01f, PROG-01d: a weight out of range shows the allowed range', async () => {
    const save = vi.fn(async () => {
      throw new ApiError(400, 'INVALID_INPUT', [{ field: 'weightKg', rule: 'OUT_OF_RANGE', min: 35, max: 300 }]);
    });
    await renderRow({ save });

    await userEvent.type(screen.getByLabelText('Morning weight'), '20');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter 35 to 300.')).toBeInTheDocument();
    expect(screen.getByLabelText('Morning weight')).toHaveAttribute('aria-invalid', 'true');
  });

  it('HOME-01f: Steps and waist opens the full log form', async () => {
    const { onMore } = await renderRow();

    await userEvent.click(screen.getByRole('button', { name: 'Steps and waist' }));

    expect(onMore).toHaveBeenCalled();
  });
});
