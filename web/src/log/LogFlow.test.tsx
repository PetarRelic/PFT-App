import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { PftApi } from '../api/apiClient';
import { ApiError } from '../api/ApiError';
import { entry, food, mealDay } from '../meals/mealsFixtures';
import { progress } from '../progress/progressFixtures';
import { fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { LogFlow } from './LogFlow';
import type { LogStep } from './logSteps';

const TODAY = '2026-12-01';
type Props = Parameters<typeof LogFlow>[0];

async function setUp(overrides: Partial<Props> & { api?: ReturnType<typeof fakeApi>; start?: LogStep } = {}) {
  const { api = fakeApi(), start = 'menu', ...rest } = overrides;
  const props = { onSaved: vi.fn(), onClose: vi.fn(), onOwnWorkout: vi.fn() };
  function Opened() {
    const [step, setStep] = useState<LogStep>(start);
    const [mealText, setMealText] = useState('');
    return (
      <LogFlow
        api={api as PftApi}
        today={TODAY}
        account="petar@mail.com"
        canDescribeMeals
        step={step}
        onStep={setStep}
        mealText={mealText}
        onMealTextChange={setMealText}
        {...props}
        {...rest}
      />
    );
  }
  await renderWithI18n(<Opened />);
  return { api, ...props };
}

const row = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}`) });

describe('LogFlow: the menu', () => {
  beforeEach(() => localStorage.clear());

  it("ORG-7c: shows today's value or that it is missing on each row", async () => {
    await setUp({ api: fakeApi({ getProgress: vi.fn(async () => progress({ days: [{ date: TODAY, sleepHours: 7.5, weightKg: 92.4 }] })) }) });

    expect(screen.getByRole('dialog', { name: 'What do you want to log?' })).toBeInTheDocument();
    expect(await screen.findByText('Today: slept 7.5 h, 92.4 kg')).toBeInTheDocument();
    expect(await row('Waist')).toHaveTextContent('Not logged today');
    expect(await row('Steps')).toHaveTextContent('Not logged today');
    for (const way of ['Describe', 'Scan', 'Search']) {
      expect(screen.getByRole('button', { name: way })).toBeEnabled();
    }
  });

  it('ORG-7c: says when the waist is due this week, and shows logged waist and steps', async () => {
    await setUp({ api: fakeApi({ getProgress: vi.fn(async () => progress({ waistDue: true })) }) });

    expect(await screen.findByText('Not measured this week')).toBeInTheDocument();
    expect(await row('Steps')).toHaveTextContent('Today: 6,500');
  });

  it('ORG-3d: leaves out Describe without AI logging', async () => {
    await setUp({ canDescribeMeals: false });

    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Describe' })).not.toBeInTheDocument();
  });

  it('ORG-7g: allows only My own workout offline', async () => {
    const { api, onOwnWorkout } = await setUp({ offline: true });

    for (const name of ['Sleep and weight', 'Waist', 'Steps']) {
      expect(await row(name)).toBeDisabled();
      expect(await row(name)).toHaveTextContent('Needs a connection');
    }
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
    expect(api.getProgress).not.toHaveBeenCalled();
    await userEvent.click(await row('My own workout'));

    expect(onOwnWorkout).toHaveBeenCalled();
  });
});

describe('LogFlow: food (ORG-7d)', () => {
  beforeEach(() => localStorage.clear());
  const breakfastEaten = () => fakeApi({ getMealDay: vi.fn(async () => mealDay({ entries: [entry({ mealType: 'BREAKFAST' })] })), searchFoods: vi.fn(async () => [food()]) });

  async function pickEgg() {
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await userEvent.type(await screen.findByLabelText('Find a food'), 'egg');
    await userEvent.click(await screen.findByRole('button', { name: /Egg/ }));
  }

  it('puts food in the first empty meal and lets me change it', async () => {
    const { api, onSaved } = await setUp({ api: breakfastEaten() });

    await pickEgg();
    expect(screen.getByLabelText('Meal')).toHaveValue('LUNCH');
    await userEvent.selectOptions(screen.getByLabelText('Meal'), 'SNACK');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(api.addFoodEntry).toHaveBeenCalledWith(TODAY, { kind: 'FOOD', refId: 'egg', amount: 50, eaten: false, mealType: 'SNACK' });
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });

  it('keeps the sheet open and says so when the food is not saved', async () => {
    const api = breakfastEaten();
    api.addFoodEntry.mockRejectedValue(new ApiError(0, 'NETWORK'));
    const { onSaved } = await setUp({ api });

    await pickEgg();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('ORG-3c: Describe asks for Allow first', async () => {
    await setUp({ api: breakfastEaten() });

    await userEvent.click(screen.getByRole('button', { name: 'Describe' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Allow' }));

    expect(await screen.findByRole('dialog', { name: 'Describe your meal' })).toBeInTheDocument();
  });
});

describe('LogFlow: the short forms (ORG-7e)', () => {
  it("saves waist alone and keeps the day's other values", async () => {
    const { api, onSaved } = await setUp();

    await userEvent.click(await row('Waist'));
    const form = await screen.findByRole('dialog', { name: 'Waist' });
    await userEvent.type(within(form).getByRole('textbox', { name: 'Waist' }), '99,5');
    await userEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(api.changeDayLog).toHaveBeenCalledWith(TODAY, { waistCm: 99.5 });
    expect(api.saveDayLog).not.toHaveBeenCalled();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });

  it("sleep and weight start with today's values", async () => {
    const { api } = await setUp({ start: 'sleepWeight' });

    expect(await screen.findByLabelText('Morning weight')).toHaveValue('95');
    await userEvent.type(screen.getByLabelText('Hours slept'), '7.25');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.changeDayLog).toHaveBeenCalledWith(TODAY, { weightKg: 95, sleepHours: 7.25 });
  });

  it('says where to remove a value instead of keeping it silently', async () => {
    const { api } = await setUp({ start: 'steps' });

    await userEvent.clear(await screen.findByRole('textbox', { name: 'Steps' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('To remove a value, tap Another day.')).toBeInTheDocument();
    expect(api.changeDayLog).not.toHaveBeenCalled();
  });

  it('shows the allowed range at the field', async () => {
    const api = fakeApi({ changeDayLog: vi.fn(async () => Promise.reject(new ApiError(422, 'LOG_INVALID', [{ rule: 'OUT_OF_RANGE', field: 'waistCm', min: 40, max: 250 }]))) });
    await setUp({ api, start: 'waist' });

    await userEvent.type(await screen.findByRole('textbox', { name: 'Waist' }), '4');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter 40 to 250.')).toBeInTheDocument();
  });

  it('A11Y-4: Escape closes the sheet after Another day too', async () => {
    const { onClose } = await setUp({ start: 'waist' });
    await userEvent.click(await screen.findByRole('button', { name: 'Another day' }));
    await screen.findByRole('form', { name: 'Log a day' });

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });

  it('Another day opens the full log form with its 30 days', async () => {
    const { api, onSaved } = await setUp({ start: 'steps' });

    await userEvent.click(await screen.findByRole('button', { name: 'Another day' }));
    const form = screen.getByRole('dialog', { name: 'Log a day' });
    expect(within(form).getAllByRole('option')).toHaveLength(31);
    await userEvent.selectOptions(within(form).getByLabelText('Date'), '2026-11-30');
    await userEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(api.saveDayLog).toHaveBeenCalledWith('2026-11-30', { weightKg: 95.2, waistCm: 100 });
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });
});
