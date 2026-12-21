import howToText from './catalogue/exercise-howto.csv?raw';
import mediaText from './catalogue/exercise-media.csv?raw';

/** HOW-1: one short cue in both languages. */
export interface Cue {
  en: string;
  sr: string;
}

/** MED-1: one picture file of an exercise, with its credit. */
export interface Picture {
  frame: number;
  file: string;
  source: string;
  author: string;
  licence: string;
  changes: string;
  /** MED-1a: what a close variant does differently; set on the first picture only. */
  note?: Cue;
}

/** The catalogue files are semicolon-separated like exercises.csv: comments start with #, then a header row. */
function dataRows(text: string): string[][] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line, index, lines) => line !== '' && !line.startsWith('#') && index !== lines.findIndex((other) => other !== '' && !other.startsWith('#')))
    .map((line) => line.split(';'));
}

function grouped<T>(rows: string[][], toItem: (columns: string[]) => T): Map<string, T[]> {
  const byExercise = new Map<string, T[]>();
  for (const columns of rows) {
    const exerciseId = columns[0] ?? '';
    byExercise.set(exerciseId, [...(byExercise.get(exerciseId) ?? []), toItem(columns)]);
  }
  return byExercise;
}

export function parseCues(text: string): Map<string, Cue[]> {
  return grouped(dataRows(text), ([, en = '', sr = '']) => ({ en, sr }));
}

export function parsePictures(text: string): Map<string, Picture[]> {
  return grouped(dataRows(text), ([, frame = '', file = '', source = '', author = '', licence = '', changes = '', noteEn = '', noteSr = '']) => ({
    frame: Number(frame),
    file,
    source,
    author,
    licence,
    changes,
    ...(noteEn || noteSr ? { note: { en: noteEn, sr: noteSr } } : {}),
  }));
}

const CUES = parseCues(howToText);
const PICTURES = parsePictures(mediaText);

/** HOW-3: own exercises (own:<uuid>) are not in the files, so they have no how-to. */
export function cuesFor(exerciseId: string): Cue[] {
  return CUES.get(exerciseId) ?? [];
}

export function hasHowTo(exerciseId: string): boolean {
  return CUES.has(exerciseId);
}

/** MED-7: no pictures, one, or the first and the last when a file lists more. */
export function picturesFor(exerciseId: string): Picture[] {
  const all = [...(PICTURES.get(exerciseId) ?? [])].sort((one, other) => one.frame - other.frame);
  const first = all[0];
  const last = all.at(-1);
  return all.length > 2 && first && last ? [first, last] : all;
}

/** MED-4: every exercise with pictures, for the Sources page. */
export function allPictures(): [string, Picture[]][] {
  return [...PICTURES.entries()];
}
