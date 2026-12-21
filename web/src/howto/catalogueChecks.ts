import type { Cue, Picture } from './howtoCatalogue';

/** HOW-1, MED-2, MED-3: the build checks on the how-to files. They run as tests, so every CI build runs them. */

const MIN_CUES = 3;
const MAX_CUES = 5;
const MAX_CUE_LENGTH = 90;
const MAX_WIDTH_PX = 720;
const KB = 1024;
const MAX_FILE_BYTES = 120 * KB;
const MAX_TOTAL_BYTES = 100 * KB * KB;
/** MED-2: CC0, public domain, CC BY or CC BY-SA in any version, or Petar's own. */
const ALLOWED_LICENCE = /^(CC0|PD|OWN|CC BY \d\.\d|CC BY-SA \d\.\d)$/;

export interface MediaFile {
  name: string;
  bytes: number;
  /** Missing when the file is not a WebP image. */
  width?: number;
}

export function cueProblems(cues: Map<string, Cue[]>, exerciseIds: string[]): string[] {
  const known = new Set(exerciseIds);
  const forCatalogue = exerciseIds.flatMap((id) => cueProblemsOf(id, cues.get(id)));
  const unknown = [...cues.keys()].filter((id) => !known.has(id)).map((id) => `${id}: not in the exercise catalogue`);
  return [...forCatalogue, ...unknown];
}

function cueProblemsOf(exerciseId: string, cues: Cue[] | undefined): string[] {
  if (!cues) {
    return [`${exerciseId}: no cues`];
  }
  const count = cues.length < MIN_CUES || cues.length > MAX_CUES ? [`${exerciseId}: ${cues.length} cues, needs ${MIN_CUES} to ${MAX_CUES}`] : [];
  const texts = cues.flatMap((cue, index) => {
    const number = index + 1;
    return [
      ...(cue.en.trim() === '' ? [`${exerciseId}: cue ${number} has no English text`] : []),
      ...(cue.sr.trim() === '' ? [`${exerciseId}: cue ${number} has no Serbian text`] : []),
      ...(Math.max(cue.en.length, cue.sr.length) > MAX_CUE_LENGTH ? [`${exerciseId}: cue ${number} is longer than ${MAX_CUE_LENGTH} characters`] : []),
    ];
  });
  return [...count, ...texts];
}

export function mediaProblems(pictures: Map<string, Picture[]>, files: MediaFile[], exerciseIds: string[]): string[] {
  const known = new Set(exerciseIds);
  const rows = [...pictures.entries()].flatMap(([exerciseId, list]) => list.map((picture) => ({ exerciseId, picture })));
  const listed = new Set(rows.map((row) => row.picture.file));
  const present = new Map(files.map((file) => [file.name, file]));
  const unlisted = files.filter((file) => !listed.has(file.name)).map((file) => `${file.name}: no row in exercise-media.csv`);
  const perRow = rows.flatMap(({ exerciseId, picture }) => rowProblems(exerciseId, picture, present.get(picture.file), known));
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  const total = totalBytes > MAX_TOTAL_BYTES ? [`all media together are ${Math.round(totalBytes / KB / KB)} MB, the most is 100 MB`] : [];
  return [...unlisted, ...perRow, ...total];
}

function rowProblems(exerciseId: string, picture: Picture, file: MediaFile | undefined, known: Set<string>): string[] {
  const name = picture.file;
  const own = picture.licence === 'OWN';
  return [
    ...(file ? [] : [`${name}: listed but the file is missing`]),
    ...(known.has(exerciseId) ? [] : [`${name}: ${exerciseId} is not in the exercise catalogue`]),
    ...(ALLOWED_LICENCE.test(picture.licence) ? [] : [`${name}: licence "${picture.licence}" is not allowed`]),
    ...(own || picture.author ? [] : [`${name}: no author`]),
    ...(own || picture.source ? [] : [`${name}: no source`]),
    ...(picture.note && (!picture.note.en || !picture.note.sr) ? [`${name}: the note needs English and Serbian`] : []),
    ...(file ? fileProblems(file) : []),
  ];
}

function fileProblems(file: MediaFile): string[] {
  if (!file.name.endsWith('.webp') || file.width === undefined) {
    return [`${file.name}: not a WebP image`];
  }
  return [
    ...(file.width > MAX_WIDTH_PX ? [`${file.name}: ${file.width} px wide, the most is ${MAX_WIDTH_PX}`] : []),
    ...(file.bytes > MAX_FILE_BYTES ? [`${file.name}: ${Math.round(file.bytes / KB)} KB, the most is 120 KB`] : []),
  ];
}

/** MED-3: the width stored in a WebP file's header (lossy VP8, lossless VP8L or extended VP8X), or undefined. */
export function webpWidth(bytes: Uint8Array): number | undefined {
  const text = (start: number, length: number) => String.fromCharCode(...bytes.subarray(start, start + length));
  if (bytes.length < 30 || text(0, 4) !== 'RIFF' || text(8, 4) !== 'WEBP') {
    return undefined;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  switch (text(12, 4)) {
    case 'VP8 ':
      return view.getUint16(26, true) & 0x3fff;
    case 'VP8L':
      return (view.getUint32(21, true) & 0x3fff) + 1;
    case 'VP8X':
      return (view.getUint32(24, true) & 0xffffff) + 1;
    default:
      return undefined;
  }
}
