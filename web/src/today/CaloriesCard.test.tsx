import { screen, within } from '@testing-library/react';
import { mealDay } from '../meals/mealsFixtures';
import { renderWithI18n } from '../test/renderWithI18n';
import { CaloriesCard } from './CaloriesCard';

const HALF_EATEN = mealDay({
  target: { kcal: 2480, proteinG: 162, fatG: 69, carbsG: 303, floorKcal: 1500, lowCarb: false },
  eaten: { kcal: 1240, proteinG: 96, fatG: 41, carbsG: 132 },
});

describe('CaloriesCard', () => {
  it('HOME-01b: shows the kcal left in the ring', async () => {
    await renderWithI18n(<CaloriesCard day={HALF_EATEN} />);

    const card = screen.getByRole('region', { name: 'Calories today' });
    expect(within(card).getByText('1,240')).toBeInTheDocument();
    expect(within(card).getByText('kcal left')).toBeInTheDocument();
  });

  it('HOME-01c: shows eaten against target for protein, fat and carbs', async () => {
    await renderWithI18n(<CaloriesCard day={HALF_EATEN} />);

    expect(screen.getByRole('meter', { name: 'Protein' })).toHaveAttribute('aria-valuenow', '96');
    expect(screen.getByText('96 / 162 g')).toBeInTheDocument();
    expect(screen.getByText('41 / 69 g')).toBeInTheDocument();
    expect(screen.getByText('132 / 303 g')).toBeInTheDocument();
  });

  it('HOME-01c: a bar stops at full but shows the real amount', async () => {
    await renderWithI18n(<CaloriesCard day={mealDay({ eaten: { kcal: 900, proteinG: 200, fatG: 10, carbsG: 10 } })} />);

    const protein = screen.getByRole('meter', { name: 'Protein' });
    expect(protein).toHaveAttribute('aria-valuenow', '162');
    expect(screen.getByText('200 / 162 g')).toBeInTheDocument();
  });

  it('A11Y-7: the ring has a text alternative with the same numbers', async () => {
    await renderWithI18n(<CaloriesCard day={HALF_EATEN} />);

    expect(screen.getByRole('img', { name: '1,240 of 2,480 kcal eaten, 1,240 left' })).toBeInTheDocument();
  });

  it('HOME-01b: over the target it shows kcal over', async () => {
    await renderWithI18n(<CaloriesCard day={mealDay({ eaten: { kcal: 2400, proteinG: 0, fatG: 0, carbsG: 0 } })} />);

    expect(screen.getByText('190')).toBeInTheDocument();
    expect(screen.getByText('kcal over')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2,400 of 2,210 kcal eaten, 190 over' })).toBeInTheDocument();
  });

  it('SKL-06: numbers follow the Serbian format', async () => {
    await renderWithI18n(<CaloriesCard day={HALF_EATEN} />, 'sr-Latn');

    expect(screen.getByText('1.240')).toBeInTheDocument();
    expect(screen.getByText('kcal preostalo')).toBeInTheDocument();
  });
});
