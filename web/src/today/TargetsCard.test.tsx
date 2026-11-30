import { screen } from '@testing-library/react';
import type { Targets } from '../api/types';
import { CAL_A_TARGETS } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { TargetsCard } from './TargetsCard';

const LOW_CARB_TARGETS: Targets = {
  ...CAL_A_TARGETS,
  targetKcal: 1790,
  trainingDay: { kcal: 1940, proteinG: 153, fatG: 97, carbsG: 115 },
  restDay: { kcal: 1680, proteinG: 153, fatG: 93, carbsG: 77 },
};

describe('TargetsCard', () => {
  it("GYM-02g: on a training day it leads with today's target and shows the average under it", async () => {
    await renderWithI18n(<TargetsCard targets={LOW_CARB_TARGETS} todayKind="TRAINING" />);

    const headline = screen.getByRole('group', { name: 'Today, training day' });
    expect(headline).toHaveTextContent('1,940');
    expect(screen.getByText('Average per day: 1,790 kcal')).toBeInTheDocument();
    expect(screen.queryByText('Daily calories')).not.toBeInTheDocument();
  });

  it("GYM-02g: on a rest day it leads with the rest day's target", async () => {
    await renderWithI18n(<TargetsCard targets={LOW_CARB_TARGETS} todayKind="REST" />);

    expect(screen.getByRole('group', { name: 'Today, rest day' })).toHaveTextContent('1,680');
  });

  it('GYM-02g, PRF-00e: without a known day it labels the number as the average per day', async () => {
    await renderWithI18n(<TargetsCard targets={LOW_CARB_TARGETS} />);

    expect(screen.getByRole('group', { name: 'Average per day' })).toHaveTextContent('1,790');
  });

  it('GYM-02g: when both days have the same target it keeps one daily number', async () => {
    await renderWithI18n(<TargetsCard targets={CAL_A_TARGETS} todayKind="TRAINING" />);

    expect(screen.getByRole('group', { name: 'Daily calories' })).toHaveTextContent('2,210');
    expect(screen.queryByText(/Average per day/)).not.toBeInTheDocument();
  });
});
