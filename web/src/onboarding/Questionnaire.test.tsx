import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/ApiError';
import { food } from '../meals/mealsFixtures';
import { answers, CAL_A_BODY, fakeApi } from '../test/fakeApi';
import { renderWithI18n } from '../test/renderWithI18n';
import { Questionnaire } from './Questionnaire';

function renderQuestionnaire(api = fakeApi(), language: 'en' | 'sr-Latn' = 'en', onComplete = vi.fn()) {
  return renderWithI18n(<Questionnaire api={api} disclaimerVersion={1} onComplete={onComplete} onLogOut={vi.fn()} />, language);
}

async function fillBody() {
  await userEvent.click(await screen.findByLabelText('Male'));
  await userEvent.type(screen.getByLabelText('Birth date'), '1991-06-15');
  await userEvent.type(screen.getByLabelText('Height'), '180');
  await userEvent.type(screen.getByLabelText('Current weight'), '95');
  await userEvent.click(screen.getByLabelText(/Moderate/));
}

describe('Questionnaire', () => {
  it('PRF-00c: continues at the step the server says is next, with earlier answers kept', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'GOAL', complete: false }, body: CAL_A_BODY })) });

    await renderQuestionnaire(api);

    expect(await screen.findByRole('heading', { name: 'Where do you want to be, and how fast?' })).toBeInTheDocument();
    expect(screen.getByText('Now 95 kg')).toBeInTheDocument();
  });

  it('PRF-01a: body data is sent to the server and the goal step follows', async () => {
    const api = fakeApi({ saveBody: vi.fn(async () => answers({ body: CAL_A_BODY })) });
    await renderQuestionnaire(api);

    await fillBody();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(api.saveBody).toHaveBeenCalledWith(CAL_A_BODY);
    expect(await screen.findByRole('progressbar', { name: 'Step 2 of 6' })).toBeInTheDocument();
  });

  it('ONB-4: a decimal comma is read as a decimal in Serbian', async () => {
    const api = fakeApi({ saveBody: vi.fn(async () => answers({ body: CAL_A_BODY })) });
    await renderQuestionnaire(api, 'sr-Latn');

    await userEvent.click(await screen.findByLabelText('Muški'));
    await userEvent.type(screen.getByLabelText('Datum rođenja'), '1991-06-15');
    await userEvent.type(screen.getByLabelText('Visina'), '180,5');
    await userEvent.type(screen.getByLabelText('Trenutna težina'), '95,2');
    await userEvent.click(screen.getByLabelText(/Umerena/));
    await userEvent.click(screen.getByRole('button', { name: 'Dalje' }));

    expect(api.saveBody).toHaveBeenCalledWith(expect.objectContaining({ heightCm: 180.5, weightKg: 95.2 }));
  });

  it('PRF-01b, ONB-2: every wrong field shows its allowed range and the step stays', async () => {
    const api = fakeApi({
      saveBody: vi.fn(async () => {
        throw new ApiError(422, 'RULE_VIOLATION', [
          { rule: 'OUT_OF_RANGE', field: 'heightCm', min: 100, max: 250 },
          { rule: 'OUT_OF_RANGE', field: 'weightKg', min: 35, max: 300 },
        ]);
      }),
    });
    await renderQuestionnaire(api);

    await fillBody();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('Allowed: 100 to 250')).toBeInTheDocument();
    expect(screen.getByText('Allowed: 35 to 300')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Step 1 of 6' })).toBeInTheDocument();
  });

  it('PRF-01c: an under-18 answer stops the questionnaire with the adults-only message', async () => {
    const api = fakeApi({ saveBody: vi.fn(async () => Promise.reject(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'UNDERAGE' }]))) });
    await renderQuestionnaire(api);

    await fillBody();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('heading', { name: "We can't make a plan for you" })).toBeInTheDocument();
    expect(screen.getByText('PFT is for adults only. You must be 18 or older to use it.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });

  it('PRF-02a: the goal step shows the daily target and goal date from the preview', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'GOAL', complete: false }, body: CAL_A_BODY })) });
    await renderQuestionnaire(api);

    await userEvent.type(await screen.findByLabelText('Goal weight'), '85');
    await userEvent.click(screen.getByLabelText(/Faster, 0.75%/));

    await waitFor(() => expect(api.previewTargets).toHaveBeenLastCalledWith({ goalWeightKg: 85, pace: 'THREE_QUARTERS_PERCENT' }));
    expect(await screen.findByText('2,210 kcal')).toBeInTheDocument();
    expect(screen.getByText('March 16, 2027')).toBeInTheDocument();
  });

  it('PRF-02b: a goal that is too low shows the lowest healthy goal', async () => {
    const api = fakeApi({
      getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'GOAL', complete: false }, body: CAL_A_BODY })),
      saveGoal: vi.fn(async () => Promise.reject(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'GOAL_TOO_LOW', field: 'goalWeightKg', min: 60 }]))),
    });
    await renderQuestionnaire(api);

    await userEvent.type(await screen.findByLabelText('Goal weight'), '55');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('The lowest healthy goal for your height is 60 kg')).toBeInTheDocument();
  });

  it('PRF-00d: Back shows the earlier step with its answers', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'GOAL', complete: false }, body: CAL_A_BODY })) });
    await renderQuestionnaire(api);

    await userEvent.click(await screen.findByRole('button', { name: 'Back' }));

    expect(screen.getByLabelText('Height')).toHaveValue('180');
    expect(screen.getByLabelText('Male')).toBeChecked();
  });

  it('PRF-03b: all equipment is ticked by default', async () => {
    await renderQuestionnaire(fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'TRAINING', complete: false } })) }));

    for (const name of ['Barbell', 'Dumbbells', 'Bench', 'Cable machine', 'Weight machines', 'Pull-up bar']) {
      expect(await screen.findByLabelText(name)).toBeChecked();
    }
  });

  it('PRF-03a: training days, a quick session length and experience are saved', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'TRAINING', complete: false } })) });
    await renderQuestionnaire(api);

    await userEvent.click(await screen.findByLabelText('4'));
    await userEvent.click(screen.getByRole('button', { name: '75 min' }));
    await userEvent.click(screen.getByLabelText(/Advanced/));
    await userEvent.click(screen.getByLabelText('Bench'));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(api.saveTraining).toHaveBeenCalledWith({
      daysPerWeek: 4,
      sessionMinutes: 75,
      experience: 'ADVANCED',
      equipment: ['BARBELL', 'DUMBBELLS', 'CABLE_MACHINE', 'WEIGHT_MACHINES', 'PULL_UP_BAR'],
    });
  });

  it('PRF-04: food choices are saved, with 4 meals and balanced carbs preselected', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'FOOD', complete: false } })) });
    await renderQuestionnaire(api);

    await userEvent.click(await screen.findByLabelText('Lactose'));
    await userEvent.click(screen.getByLabelText('Mushrooms'));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(api.saveFood).toHaveBeenCalledWith({
      dietType: 'OMNIVORE',
      allergies: ['LACTOSE'],
      dislikedGroups: ['MUSHROOMS'],
      mealsPerDay: 4,
      carbStyle: 'BALANCED',
      dislikedFoods: [],
      exceptions: [],
    });
  });

  it('PRF-04e, PRF-04f, UI-10: a disliked single food and canned tuna as an exception to disliked fish are saved', async () => {
    const tuna = food({ id: 'tuna-water', nameSr: 'Tunjevina u sopstvenom soku', nameEn: 'Canned tuna in water', category: 'FISH', allergens: ['FISH'], unit: undefined });
    const beetroot = food({ id: 'beetroot', nameSr: 'Cvekla', nameEn: 'Beetroot', category: 'VEGETABLES', allergens: [], unit: undefined });
    const api = fakeApi({
      getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'FOOD', complete: false } })),
      searchFoods: vi.fn(async (query: string) => (query.startsWith('tun') ? [tuna] : [beetroot, tuna])),
    });
    await renderQuestionnaire(api);

    const groups = await screen.findByRole('group', { name: 'Food groups you dislike' });
    await userEvent.click(within(groups).getByLabelText('Fish'));
    await userEvent.type(screen.getByLabelText('Add a food you dislike'), 'cv');
    expect(await screen.findByRole('button', { name: /Beetroot/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Canned tuna/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Beetroot/ }));
    await userEvent.type(screen.getByLabelText('Add a food you still eat, like canned tuna'), 'tun');
    await userEvent.click(await screen.findByRole('button', { name: /Canned tuna/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(api.saveFood).toHaveBeenCalledWith(expect.objectContaining({ dislikedGroups: ['FISH'], dislikedFoods: ['beetroot'], exceptions: ['tuna-water'] }));
  });

  it('PRF-04e: vegetarian marks the meat groups as not needed and does not send them', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'FOOD', complete: false } })) });
    await renderQuestionnaire(api);

    await userEvent.click(await screen.findByLabelText('Pork'));
    await userEvent.click(screen.getByLabelText('Vegetarian'));

    expect(screen.getByLabelText(/Pork/)).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(api.saveFood).toHaveBeenCalledWith(expect.objectContaining({ dietType: 'VEGETARIAN', dislikedGroups: [] }));
  });

  it('PRF-06b: Next stays disabled until the disclaimer is accepted', async () => {
    const api = fakeApi({ getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'HEALTH', complete: false } })) });
    await renderQuestionnaire(api);

    expect(await screen.findByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText(/We are not doctors, dietitians, or certified personal trainers/)).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('I have read and accept this'));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(api.saveHealth).toHaveBeenCalledWith({ conditions: [], acceptedDisclaimerVersion: 1 });
  });

  it('PRF-06a: a health condition stops the questionnaire with the doctor message', async () => {
    const api = fakeApi({
      getProfile: vi.fn(async () => answers({ onboarding: { nextStep: 'HEALTH', complete: false } })),
      saveHealth: vi.fn(async () => Promise.reject(new ApiError(422, 'RULE_VIOLATION', [{ rule: 'NEEDS_PROFESSIONAL' }]))),
    });
    await renderQuestionnaire(api);

    await userEvent.click(await screen.findByLabelText('I am pregnant'));
    await userEvent.click(screen.getByLabelText('I have read and accept this'));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText(/please get a plan from a doctor or a registered dietitian/)).toBeInTheDocument();
  });

  it('PRF-00e, PRF-00f: the summary shows the targets and Create my plan completes', async () => {
    const onComplete = vi.fn();
    const api = fakeApi({
      getProfile: vi.fn(async () => answers({
        onboarding: { nextStep: 'SUMMARY', complete: false },
        training: { daysPerWeek: 4, sessionMinutes: 60, experience: 'BEGINNER', equipment: [] },
      })),
    });
    await renderQuestionnaire(api, 'en', onComplete);

    expect(await screen.findByText(/2,210/)).toBeInTheDocument();
    expect(screen.getByText('162 g')).toBeInTheDocument();
    expect(screen.getByText('March 16, 2027')).toBeInTheDocument();
    expect(screen.getByText('0.67 kg a week')).toBeInTheDocument();
    expect(screen.getByText(/Your pace was capped/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Create my plan' }));

    expect(api.completeOnboarding).toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalled();
  });

  it('SKL-10: a server that does not answer gives a clear message', async () => {
    const api = fakeApi({ saveBody: vi.fn(async () => Promise.reject(new ApiError(0, 'NETWORK'))) });
    await renderQuestionnaire(api);

    await fillBody();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The server did not answer');
  });
});
