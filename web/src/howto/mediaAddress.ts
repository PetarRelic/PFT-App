/**
 * MED-6: where the exercise pictures are served from: a base address plus the file name. By default the web app
 * itself; moving the pictures to object storage later changes only VITE_MEDIA_BASE_URL (and the CSP).
 */
export const MEDIA_FOLDER = '/exercise-media/';

export function mediaUrl(file: string, base: string = import.meta.env.VITE_MEDIA_BASE_URL || MEDIA_FOLDER): string {
  return `${base.endsWith('/') ? base : `${base}/`}${file}`;
}
