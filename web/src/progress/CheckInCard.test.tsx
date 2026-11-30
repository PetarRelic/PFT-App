import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { CheckInCard } from './CheckInCard';
import { checkIn } from './progressFixtures';

describe('CheckInCard', () => {
  it('ADJ-11: on track says so with the latest rate and keeps the target', async () => {
    await renderWithI18n(<CheckInCard checkIn={checkIn()} targetKcal={2480} onAnswer={vi.fn()} />);

    expect(screen.getByText('On track at 0.55% a week')).toBeInTheDocument();
    expect(screen.getByText('No change to your 2,480 kcal target.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
  });

  it('PROG-04a, PROG-04b: a suggestion shows the new number and can be accepted', async () => {
    const onAnswer = vi.fn();
    const suggestion = { kcalChange: -100, stepChange: 0, targetKcal: 2110, stepTarget: 8000 };
    await renderWithI18n(<CheckInCard checkIn={checkIn({ result: 'TOO_SLOW', suggestion })} targetKcal={2210} onAnswer={onAnswer} />);

    expect(screen.getByText('Eat 100 kcal less: 2,110 kcal a day.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));

    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it('PROG-04c: Not now dismisses the suggestion', async () => {
    const onAnswer = vi.fn();
    const suggestion = { kcalChange: 100, stepChange: 0, targetKcal: 2310, stepTarget: 8000 };
    await renderWithI18n(<CheckInCard checkIn={checkIn({ result: 'TOO_FAST', suggestion })} targetKcal={2210} onAnswer={onAnswer} />);

    expect(screen.getByText('Eat 100 kcal more: 2,310 kcal a day.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));

    expect(onAnswer).toHaveBeenCalledWith(false);
  });

  it('ADJ-4: at the floor the suggestion is more steps', async () => {
    const suggestion = { kcalChange: 0, stepChange: 1500, targetKcal: 1200, stepTarget: 9500 };
    await renderWithI18n(<CheckInCard checkIn={checkIn({ result: 'FLOOR_REACHED', suggestion })} targetKcal={1200} onAnswer={vi.fn()} />);

    expect(screen.getByText(/walk more instead: 9,500 steps a day/)).toBeInTheDocument();
  });

  it('PROG-04b: an answered suggestion shows the answer instead of the buttons', async () => {
    const suggestion = { kcalChange: -100, stepChange: 0, targetKcal: 2110, stepTarget: 8000 };
    await renderWithI18n(
      <CheckInCard checkIn={checkIn({ result: 'TOO_SLOW', suggestion, answer: 'ACCEPTED' })} targetKcal={2110} onAnswer={vi.fn()} />,
    );

    expect(screen.getByText('New target saved: 2,110 kcal a day.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
  });

  it('ADJ-9, decision 2: asks to log food first', async () => {
    await renderWithI18n(<CheckInCard checkIn={checkIn({ result: 'LOG_FOOD_FIRST' })} targetKcal={2210} onAnswer={vi.fn()} />);

    expect(screen.getByText('Log your food for a week first')).toBeInTheDocument();
  });

  it('PROG-05: recomposition is good news', async () => {
    await renderWithI18n(<CheckInCard checkIn={checkIn({ result: 'RECOMPOSITION' })} targetKcal={2210} onAnswer={vi.fn()} />);

    expect(screen.getByText('You are likely losing fat and gaining muscle')).toBeInTheDocument();
  });

  it('CHK-2: says how many weigh-ins are missing', async () => {
    await renderWithI18n(
      <CheckInCard checkIn={checkIn({ result: 'INSUFFICIENT_DATA', ratesPercent: undefined, weighInsNeeded: 2 })} targetKcal={2210} onAnswer={vi.fn()} />,
    );

    expect(screen.getByText(/2 more weigh-ins/)).toBeInTheDocument();
  });

  it('CHK-5: while waiting it says why there is no suggestion', async () => {
    await renderWithI18n(<CheckInCard checkIn={checkIn({ result: 'TOO_SLOW', waiting: true })} targetKcal={2110} onAnswer={vi.fn()} />);

    expect(screen.getByText(/Give the new target two weeks/)).toBeInTheDocument();
  });

  it('CHK-7: tells once that the targets follow the new weight', async () => {
    await renderWithI18n(
      <CheckInCard checkIn={checkIn({ newWeight: { weightKg: 92.9, targetKcal: 2170 } })} targetKcal={2170} onAnswer={vi.fn()} />,
    );

    expect(screen.getByText('Targets updated for your new weight of 92.9 kg: 2,170 kcal a day.')).toBeInTheDocument();
  });
});
