import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { WeekSummary } from '../api/progressTypes';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { ProgressScreen } from './ProgressScreen';
import { checkIn, progress, weekSummary } from './progressFixtures';

describe('ProgressScreen', () => {
  it('UI-1, PROG-02: shows the 7-day average, the chart and the tiles', async () => {
    const api = fakeApi();
    renderWithI18n(<ProgressScreen api={api} />);

    expect(await screen.findByText('95.2')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Weight trend/ })).toBeInTheDocument();
    expect(screen.getByText('−1.8 kg')).toBeInTheDocument();
    expect(screen.getByText('−0.5 kg/wk')).toBeInTheDocument();
    expect(screen.getByText('−1.5 cm')).toBeInTheDocument();
    expect(screen.getByText(/Goal 85 kg/)).toBeInTheDocument();
    expect(api.getProgress).toHaveBeenCalledWith('FOUR_WEEKS');
  });

  it('PROG-02c: switches the range', async () => {
    const api = fakeApi();
    renderWithI18n(<ProgressScreen api={api} />);

    await userEvent.click(await screen.findByRole('button', { name: '3M' }));

    expect(api.getProgress).toHaveBeenLastCalledWith('THREE_MONTHS');
    expect(screen.getByRole('button', { name: '3M' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('PROG-02h: with fewer than 2 weights it asks for a few weigh-ins', async () => {
    const api = fakeApi({ getProgress: vi.fn(async () => progress({ days: [{ date: '2026-12-01', weightKg: 95, averageKg: 95 }] })) });
    renderWithI18n(<ProgressScreen api={api} />);

    expect(await screen.findByText('Log your weight on a few mornings to see your trend.')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Weight trend/ })).not.toBeInTheDocument();
  });

  it('PROG-02f: says when the rate needs more weigh-ins', async () => {
    const api = fakeApi({ getProgress: vi.fn(async () => progress({ rateKgPerWeek: undefined, waistChangeCm: undefined })) });
    renderWithI18n(<ProgressScreen api={api} />);

    expect(await screen.findByText('Need more weigh-ins')).toBeInTheDocument();
    expect(screen.getByText('Not logged yet')).toBeInTheDocument();
  });

  it('ORG-7f, ORG-9a: has no Log button and no waist card', async () => {
    renderWithI18n(<ProgressScreen api={fakeApi({ getProgress: vi.fn(async () => progress({ waistDue: true })) })} />);

    await screen.findByText('95.2');
    expect(screen.queryByRole('button', { name: /^Log/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Measure your waist')).not.toBeInTheDocument();
  });

  it('ORG-9b: opened from the line on Today, it starts at the check-in', async () => {
    const suggestion = { kcalChange: -100, stepChange: 0, targetKcal: 2110, stepTarget: 8000 };
    const api = fakeApi({ getProgress: vi.fn(async () => progress({ checkIn: checkIn({ result: 'TOO_SLOW', suggestion }) })) });
    renderWithI18n(<ProgressScreen api={api} startAtCheckIn />);

    await screen.findByRole('button', { name: 'Accept' });
    expect(document.activeElement).toContainElement(screen.getByRole('button', { name: 'Accept' }));
  });

  it('PROG-04b: answering the check-in reloads the progress', async () => {
    const suggestion = { kcalChange: -100, stepChange: 0, targetKcal: 2110, stepTarget: 8000 };
    const api = fakeApi({
      getProgress: vi.fn(async () => progress({ checkIn: checkIn({ result: 'TOO_SLOW', suggestion }) })),
      answerCheckIn: vi.fn(async () => checkIn({ result: 'TOO_SLOW', suggestion, answer: 'ACCEPTED' })),
    });
    renderWithI18n(<ProgressScreen api={api} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Accept' }));

    expect(api.answerCheckIn).toHaveBeenCalledWith('2026-11-23', true);
    expect(api.getProgress).toHaveBeenCalledTimes(2);
  });

  it('PROG-03: shows the last finished week and goes back a week', async () => {
    const api = fakeApi();
    renderWithI18n(<ProgressScreen api={api} />);

    const week = await screen.findByRole('region', { name: /Week of/ });
    expect(await within(week).findByText('3 of 4')).toBeInTheDocument();
    expect(within(week).getByText('−0.4 kg')).toBeInTheDocument();
    expect(within(week).getByText('Barbell bench press')).toBeInTheDocument();
    expect(within(week).getByText('No food logged this week')).toBeInTheDocument();
    expect(within(week).getByRole('button', { name: 'Next week' })).toBeDisabled();

    await userEvent.click(within(week).getByRole('button', { name: 'Previous week' }));

    expect(api.getWeekSummary).toHaveBeenLastCalledWith('2026-11-16');
  });

  it('SLP-02d: a saved day loads the progress and the weekly summary again, on the week shown', async () => {
    const api = fakeApi();
    const { rerender } = await renderWithI18n(<ProgressScreen api={api} dataVersion={0} />);
    await userEvent.click(within(await screen.findByRole('region', { name: /Week of/ })).getByRole('button', { name: 'Previous week' }));
    api.getWeekSummary.mockClear();

    rerender(<ProgressScreen api={api} dataVersion={1} />);

    await vi.waitFor(() => expect(api.getWeekSummary).toHaveBeenCalledWith('2026-11-16'));
    expect(api.getProgress).toHaveBeenCalledTimes(2);
  });

  it('PROG-03e: shows the days on target out of 7 with the food-logged days', async () => {
    const api = fakeApi({ getWeekSummary: vi.fn(async (weekStart: string) => weekSummary({ weekStart, foodLoggedDays: 6, daysWithinTarget: 4 })) });
    renderWithI18n(<ProgressScreen api={api} />);

    const week = await screen.findByRole('region', { name: /Week of/ });

    expect(await within(week).findByText('4 of 7 days (6 logged)')).toBeInTheDocument();
  });

  it('PROG-03a: with no finished week there is no summary', async () => {
    const api = fakeApi({ getProgress: vi.fn(async () => progress({ lastFinishedWeek: undefined })) });
    renderWithI18n(<ProgressScreen api={api} />);

    await screen.findByText('95.2');
    expect(screen.queryByRole('region', { name: /Week of/ })).not.toBeInTheDocument();
    expect(api.getWeekSummary).not.toHaveBeenCalled();
  });

  describe('SLP-02c: sleep in the weekly summary', () => {
    async function sleepRow(sleep: Partial<WeekSummary>) {
      const api = fakeApi({ getWeekSummary: vi.fn(async (weekStart: string) => weekSummary({ weekStart, ...sleep })) });
      await renderWithI18n(<ProgressScreen api={api} />);
      const week = await screen.findByRole('region', { name: /Week of/ });
      return (await within(week).findByText('Sleep')).nextElementSibling;
    }

    it('shows the average hours, the quality and the nights', async () => {
      expect(await sleepRow({ sleepHoursAverage: 7.1, sleepQualityAverage: 3.8, sleepNights: 6 })).toHaveTextContent(
        '7.1 h a night, quality 3.8 (6 of 7 nights)',
      );
    });

    it('shows only the value that was logged', async () => {
      expect(await sleepRow({ sleepHoursAverage: 7, sleepNights: 2 })).toHaveTextContent('7 h a night (2 of 7 nights)');
    });

    it('shows only the quality when no hours were logged', async () => {
      expect(await sleepRow({ sleepQualityAverage: 3.5, sleepNights: 2 })).toHaveTextContent('quality 3.5 (2 of 7 nights)');
    });

    it('says when no sleep was logged', async () => {
      expect(await sleepRow({ sleepNights: 0 })).toHaveTextContent('Not logged');
    });
  });
});
