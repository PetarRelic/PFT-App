import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '../test/renderWithI18n';
import { HowToButton } from './HowToButton';
import { HowToSheet, type HowToExercise } from './HowToSheet';

const BENCH: HowToExercise = {
  exerciseId: 'barbell-bench-press',
  nameEn: 'Barbell bench press',
  nameSr: 'Potisak sa ravne klupe',
  primaryMuscle: 'CHEST',
  secondaryMuscles: ['SHOULDERS', 'TRICEPS'],
};
const GOBLET: HowToExercise = { exerciseId: 'goblet-squat', nameEn: 'Goblet squat', nameSr: 'Goblet čučanj sa bučicom', primaryMuscle: 'QUADS', secondaryMuscles: [] };

describe('HOW-2: the How to sheet', () => {
  it('HOW-2: shows the name and the numbered cues in the app language', async () => {
    await renderWithI18n(<HowToSheet exercise={BENCH} onClose={() => {}} />);

    const sheet = screen.getByRole('dialog', { name: 'How to: Barbell bench press' });
    const cues = within(sheet).getByRole('list', { name: 'Steps' });
    expect(within(cues).getAllByRole('listitem')).toHaveLength(4);
    expect(within(cues).getAllByRole('listitem')[0]).toHaveTextContent('Eyes under the bar, feet flat on the floor.');
  });

  it('HOW-2: Serbian cues in Serbian', async () => {
    await renderWithI18n(<HowToSheet exercise={BENCH} onClose={() => {}} />, 'sr-Latn');

    expect(screen.getByRole('dialog', { name: 'Kako se radi: Potisak sa ravne klupe' })).toBeInTheDocument();
    expect(screen.getByText('Oči ispod šipke, stopala ravno na podu.')).toBeInTheDocument();
  });

  it('HOW-2a: lists the main muscle first, marked, then the secondary muscles', async () => {
    await renderWithI18n(<HowToSheet exercise={BENCH} onClose={() => {}} />);

    const works = screen.getByRole('list', { name: 'Works' });
    expect(within(works).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['chest (main)', 'shoulders', 'triceps']);
  });

  it('HOW-2a: an exercise kept without muscles shows no Works line', async () => {
    await renderWithI18n(<HowToSheet exercise={{ ...BENCH, primaryMuscle: undefined, secondaryMuscles: undefined }} onClose={() => {}} />);

    expect(screen.queryByRole('list', { name: 'Works' })).not.toBeInTheDocument();
  });

  it('MED-7, MED-6: two pictures from the media address, described for screen readers', async () => {
    await renderWithI18n(<HowToSheet exercise={BENCH} onClose={() => {}} />);

    const pictures = screen.getAllByRole('img');
    expect(pictures.map((picture) => picture.getAttribute('alt'))).toEqual(['Barbell bench press, picture 1 of 2', 'Barbell bench press, picture 2 of 2']);
    expect(pictures[0]).toHaveAttribute('src', '/exercise-media/barbell-bench-press-1.webp');
  });

  it('MED-7: an exercise with no cleared pictures shows the cues alone, with no empty frame and no credit', async () => {
    await renderWithI18n(<HowToSheet exercise={GOBLET} onClose={() => {}} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    expect(screen.queryByText(/Pictures:/)).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3);
  });

  it('MED-4a: the credit line names author, licence and source, and links to the Sources page', async () => {
    await renderWithI18n(<HowToSheet exercise={BENCH} onClose={() => {}} />);

    expect(screen.getByText('Pictures: Everkinetic, CC BY-SA 3.0, via wger.de. We made the background white, trimmed and resized them.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sources and licences' })).toHaveAttribute('href', '/sources');
  });

  it('MED-1a: a close variant says what differs', async () => {
    await renderWithI18n(<HowToSheet exercise={{ ...BENCH, exerciseId: 'overhead-press', nameEn: 'Overhead press' }} onClose={() => {}} />);

    expect(screen.getByText('The picture shows the seated version. Stand for this one.')).toBeInTheDocument();
  });

  it('HOW-2: Close and Escape close the sheet', async () => {
    const onClose = vi.fn();
    await renderWithI18n(<HowToSheet exercise={BENCH} onClose={onClose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('HOW-2, HOW-3: the How to button', () => {
  it('HOW-2: opens the sheet for a catalogue exercise', async () => {
    await renderWithI18n(<HowToButton exercise={BENCH} />);

    await userEvent.click(screen.getByRole('button', { name: 'How to: Barbell bench press' }));

    expect(screen.getByRole('dialog', { name: 'How to: Barbell bench press' })).toBeInTheDocument();
  });

  it('HOW-3: my own exercises have no How to button', async () => {
    await renderWithI18n(<HowToButton exercise={{ exerciseId: 'own:sled', nameEn: 'Sled push', nameSr: 'Sled push' }} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
