import { picturesFor } from './howtoCatalogue';
import { mediaUrl } from './mediaAddress';

interface Network {
  online: boolean;
  load: (url: string) => Promise<unknown>;
}

const browserNetwork = (): Network => ({ online: navigator.onLine, load: (url) => fetch(url) });

/**
 * MED-5: loads the pictures of a workout's exercises in the background while online, so the service worker keeps
 * them and How to works in the gym without a network. A failed load changes nothing.
 */
export function prefetchPictures(exerciseIds: string[], network: Network = browserNetwork()): void {
  if (!network.online) {
    return;
  }
  const urls = new Set([...new Set(exerciseIds)].flatMap((id) => picturesFor(id).map((picture) => mediaUrl(picture.file))));
  for (const url of urls) {
    network.load(url).catch(() => undefined);
  }
}
