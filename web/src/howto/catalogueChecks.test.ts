// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCues, parsePictures } from './howtoCatalogue';
import { cueProblems, mediaProblems, webpWidth, type MediaFile } from './catalogueChecks';

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const MEDIA_FOLDER = fromHere('../../public/exercise-media');
/** The API's exercise catalogue (CAT-1); CI checks out the whole repo, so the web check can read it. */
const API_CATALOGUE = fromHere('../../../api/domain/src/main/resources/catalogue/exercises.csv');

function catalogueIds(): string[] {
  return readFileSync(API_CATALOGUE, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.startsWith('#') && !line.startsWith('id;'))
    .map((line) => line.split(';')[0] ?? '');
}

function mediaFiles(): MediaFile[] {
  return readdirSync(MEDIA_FOLDER).map((name) => {
    const path = `${MEDIA_FOLDER}/${name}`;
    return { name, bytes: statSync(path).size, width: webpWidth(readFileSync(path)) };
  });
}

const cue = (en = 'Chest up.', sr = 'Grudi gore.') => ({ en, sr });

describe('HOW-1: the cues file', () => {
  it('HOW-1: every catalogue exercise has 3 to 5 cues in both languages, and no cue names an unknown exercise', () => {
    const cues = parseCues(readFileSync(fromHere('./catalogue/exercise-howto.csv'), 'utf8'));

    expect(cueProblems(cues, catalogueIds())).toEqual([]);
  });

  it('HOW-1: the check finds too few or too many cues, a missing language, a long cue and an unknown exercise', () => {
    const cues = new Map([
      ['squat', [cue(), cue()]],
      ['press', [cue(), cue(), cue(), cue(), cue(), cue()]],
      ['row', [cue(), cue('', 'Leđa ravna.'), cue('x'.repeat(91))]],
      ['ghost', [cue(), cue(), cue()]],
    ]);

    expect(cueProblems(cues, ['squat', 'press', 'row', 'curl'])).toEqual([
      'squat: 2 cues, needs 3 to 5',
      'press: 6 cues, needs 3 to 5',
      'row: cue 2 has no English text',
      'row: cue 3 is longer than 90 characters',
      'curl: no cues',
      'ghost: not in the exercise catalogue',
    ]);
  });

  it('HOW-1: reads one cue per row, in file order, skipping comments and the header', () => {
    const cues = parseCues('# comment\nexercise_id;cue_en;cue_sr\nsquat;Chest up.;Grudi gore.\nsquat;Sit down.;Sedi.\n');

    expect(cues.get('squat')).toEqual([cue(), cue('Sit down.', 'Sedi.')]);
  });
});

describe('MED-2: the picture list and the picture files', () => {
  it('MED-2, MED-3: every file has a row, every row has a file, licences and sizes are allowed', () => {
    const pictures = parsePictures(readFileSync(fromHere('./catalogue/exercise-media.csv'), 'utf8'));

    expect(mediaProblems(pictures, mediaFiles(), catalogueIds())).toEqual([]);
  });

  const picture = (overrides: Record<string, string> = {}) =>
    parsePictures(
      'exercise_id;frame;file;source;author;licence;changes;note_en;note_sr\n' +
        Object.entries({ exercise_id: 'squat', frame: '1', file: 'squat-1.webp', source: 'https://example.org/1', author: 'Everkinetic', licence: 'CC BY-SA 3.0', changes: 'resized', note_en: '', note_sr: '', ...overrides })
          .map(([, value]) => value)
          .join(';'),
    );
  const file = (name = 'squat-1.webp', bytes = 30_000, width = 600): MediaFile => ({ name, bytes, width });

  it('MED-2: a file without a row and a row without a file are both found', () => {
    expect(mediaProblems(picture(), [file(), file('extra.webp')], ['squat'])).toEqual(['extra.webp: no row in exercise-media.csv']);
    expect(mediaProblems(picture(), [], ['squat'])).toEqual(['squat-1.webp: listed but the file is missing']);
  });

  it.each(['CC BY-NC 4.0', 'All rights reserved', ''])('MED-2: licence "%s" is refused', (licence) => {
    expect(mediaProblems(picture({ licence }), [file()], ['squat'])).toEqual([`squat-1.webp: licence "${licence}" is not allowed`]);
  });

  it.each(['CC0', 'PD', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0'])('MED-2: licence %s is allowed', (licence) => {
    expect(mediaProblems(picture({ licence }), [file()], ['squat'])).toEqual([]);
  });

  it('MED-2: an OWN file needs no author or source; any other file needs both', () => {
    expect(mediaProblems(picture({ licence: 'OWN', author: '', source: '' }), [file()], ['squat'])).toEqual([]);
    expect(mediaProblems(picture({ author: '', source: '' }), [file()], ['squat'])).toEqual(['squat-1.webp: no author', 'squat-1.webp: no source']);
  });

  it('MED-2: a row for an exercise not in the catalogue is found', () => {
    expect(mediaProblems(picture(), [file()], ['press'])).toEqual(['squat-1.webp: squat is not in the exercise catalogue']);
  });

  it('MED-1a: a note needs both languages', () => {
    expect(mediaProblems(picture({ note_en: 'Stand for this one.' }), [file()], ['squat'])).toEqual(['squat-1.webp: the note needs English and Serbian']);
  });

  it('MED-3: an image that is not WebP, too wide or too heavy is found', () => {
    expect(mediaProblems(picture({ file: 'squat-1.png' }), [file('squat-1.png')], ['squat'])).toEqual(['squat-1.png: not a WebP image']);
    expect(mediaProblems(picture(), [file('squat-1.webp', 130_000, 721)], ['squat'])).toEqual([
      'squat-1.webp: 721 px wide, the most is 720',
      'squat-1.webp: 127 KB, the most is 120 KB',
    ]);
  });

  it('MED-2: all media together may not pass 100 MB', () => {
    const many = Array.from({ length: 900 }, (_, index) => file(`squat-${index + 1}.webp`, 120_000));
    const rows = parsePictures(
      'exercise_id;frame;file;source;author;licence;changes;note_en;note_sr\n' +
        many.map((one, index) => `squat;${index + 1};${one.name};https://example.org;A;CC0;resized;;`).join('\n'),
    );

    expect(mediaProblems(rows, many, ['squat'])).toEqual(['all media together are 103 MB, the most is 100 MB']);
  });

  it('MED-3: reads the width of each kind of WebP file', () => {
    const lossy = Buffer.alloc(30);
    lossy.write('RIFF', 0);
    lossy.write('WEBPVP8 ', 8);
    lossy.writeUInt16LE(600 & 0x3fff, 26);
    const lossless = Buffer.alloc(30);
    lossless.write('RIFF', 0);
    lossless.write('WEBPVP8L', 8);
    lossless.writeUInt32LE((720 - 1) | ((400 - 1) << 14), 21);
    const extended = Buffer.alloc(30);
    extended.write('RIFF', 0);
    extended.write('WEBPVP8X', 8);
    extended.writeUIntLE(512 - 1, 24, 3);

    expect([webpWidth(lossy), webpWidth(lossless), webpWidth(extended), webpWidth(Buffer.from('not an image'))]).toEqual([600, 720, 512, undefined]);
  });
});
