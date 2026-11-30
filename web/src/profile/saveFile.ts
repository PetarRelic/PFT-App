import type { ExportFile } from '../api/apiClient';

/** The two URL functions saveFile needs; tests pass fakes because jsdom has neither. */
export interface ObjectUrls {
  createObjectURL(content: Blob): string;
  revokeObjectURL(url: string): void;
}

/** PRIV-01b: makes the browser save the file under its own name, then frees the temporary address. */
export function saveFile(file: ExportFile, urls: ObjectUrls = URL): void {
  const url = urls.createObjectURL(file.content);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.fileName;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    urls.revokeObjectURL(url);
  }
}
