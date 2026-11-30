import type { Today } from '../api/gymTypes';
import type { MealDay } from '../api/mealTypes';
import type { Progress } from '../api/progressTypes';

/** PWA-5, PWA-6: the last Today data of the signed-in account, kept on this phone to open the app offline. */
export interface TodaySnapshot {
  /** The account's email: only its own data is kept, and logging out removes it. */
  owner: string;
  disclaimerVersion: number;
  /** When the copy was last updated, as an ISO instant. */
  savedAt: string;
  /** The day in Belgrade the copy is for. */
  date: string;
  today?: Today;
  mealDay?: MealDay;
  progress?: Progress;
}

export type SnapshotPart = Partial<Pick<TodaySnapshot, 'today' | 'mealDay' | 'progress'>>;

/** PWA-6: only the last copy is kept. */
export interface TodayCache {
  load(): Promise<TodaySnapshot | undefined>;
  save(snapshot: TodaySnapshot): Promise<void>;
  clear(): Promise<void>;
}

/** PWA-6: a new day or another account starts a fresh copy; otherwise the new part is added to it. */
export function merged(previous: TodaySnapshot | undefined, base: Omit<TodaySnapshot, keyof SnapshotPart>, part: SnapshotPart): TodaySnapshot {
  const continues = previous?.owner === base.owner && previous.date === base.date;
  return { ...(continues ? previous : {}), ...base, ...part };
}

const DATABASE = 'pft-today';
const STORE = 'snapshot';
const KEY = 'last';

/** PWA-6: IndexedDB, in its own database so the workouts database (WRK-2) keeps its version. */
export function indexedDbTodayCache(): TodayCache {
  let opened: Promise<IDBDatabase> | undefined;

  function database(): Promise<IDBDatabase> {
    opened ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB did not open'));
    });
    return opened;
  }

  async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const transaction = (await database()).transaction(STORE, mode);
    const request = work(transaction.objectStore(STORE));
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'));
    });
  }

  return {
    load: () => run<TodaySnapshot | undefined>('readonly', (store) => store.get(KEY)),
    save: async (snapshot) => {
      await run('readwrite', (store) => store.put(snapshot, KEY));
    },
    clear: async () => {
      await run('readwrite', (store) => store.delete(KEY));
    },
  };
}

/** For tests, and for browsers where IndexedDB is missing. */
export function memoryTodayCache(initial?: TodaySnapshot): TodayCache {
  let kept = initial && structuredClone(initial);
  return {
    load: async () => kept && structuredClone(kept),
    save: async (snapshot) => {
      kept = structuredClone(snapshot);
    },
    clear: async () => {
      kept = undefined;
    },
  };
}
