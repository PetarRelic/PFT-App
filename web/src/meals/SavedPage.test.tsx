import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { entry, mealDay, myMeal } from './mealsFixtures';
import { SavedPage } from './SavedPage';

const TODAY = '2026-12-01';

async function setUp(api = fakeApi(), day = mealDay({ entries: [entry()] })) {
  const onBack = vi.fn();
  await renderWithI18n(<SavedPage api={api} day={day} onBack={onBack} />);
  return { api, onBack };
}

const openTab = async (name: string) => userEvent.click(await screen.findByRole('tab', { name }));

describe('SavedPage', () => {
  it('ORG-10a: shows my foods, my meals and day templates on one Saved page', async () => {
    await setUp(fakeApi({ listMyMeals: vi.fn(async () => [myMeal()]) }));

    expect(screen.getByRole('heading', { level: 1, name: 'Saved' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['My foods', 'My meals', 'Day templates']);
    expect(await screen.findByRole('button', { name: 'Add by hand' })).toBeInTheDocument();
    await openTab('My meals');
    expect(await screen.findByText('Moja tortilja')).toBeInTheDocument();
    await openTab('Day templates');
    expect(await screen.findByRole('region', { name: 'Day templates' })).toBeInTheDocument();
  });

  it('a form opened on the page hides its title and tabs', async () => {
    await setUp();

    await userEvent.click(await screen.findByRole('button', { name: 'Add by hand' }));

    expect(screen.queryByRole('tab', { name: 'My meals' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('ORG-10b, MEAL-10a: saves the day that was open in Food as a template', async () => {
    const { api } = await setUp();
    await openTab('Day templates');

    expect(screen.getByRole('region', { name: /Tuesday, December 1/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save this day as my training day' }));

    expect(api.saveMealTemplate).toHaveBeenCalledWith('TRAINING', TODAY);
    expect(await screen.findByText('Saved. Your next training day starts with these meals.')).toBeInTheDocument();
  });

  it('ORG-10b: a day without food can not be saved as a template', async () => {
    await setUp(fakeApi(), mealDay({ entries: [] }));
    await openTab('Day templates');

    expect(screen.getByRole('button', { name: 'Save this day as my training day' })).toBeDisabled();
  });

  it('MEAL-10c: shows the saved templates and deletes one', async () => {
    const template = { dayKind: 'TRAINING' as const, entries: [] };
    const { api } = await setUp(fakeApi({ listMealTemplates: vi.fn(async () => [template]) }));
    await openTab('Day templates');

    const templates = screen.getByRole('region', { name: 'Day templates' });
    expect(await within(templates).findByText('Meals: 0')).toBeInTheDocument();
    expect(within(templates).getByText('Not saved')).toBeInTheDocument();
    await userEvent.click(within(templates).getByRole('button', { name: 'Delete Training day template' }));

    expect(api.deleteMealTemplate).toHaveBeenCalledWith('TRAINING');
  });

  it('Back leaves the page', async () => {
    const { onBack } = await setUp();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(onBack).toHaveBeenCalled();
  });
});
