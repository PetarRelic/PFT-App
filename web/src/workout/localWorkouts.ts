import type { FieldError } from '../api/types';
import type { WorkoutDraft } from './draft';

/**
 * A workout kept on the phone (WRK-2): open while it is being logged, pending after Finish until the server has
 * it (WRK-3, WRK-4), refused when the server said no (WRK-5).
 */
export interface LocalWorkout {
  /** The account's email, so people sharing a phone see only their own workouts. */
  owner: string;
  state: 'open' | 'pending' | 'refused';
  draft: WorkoutDraft;
  finishedAt?: string;
  problem?: { code: string; errors: FieldError[] };
}

export interface LocalWorkoutStore {
  all(owner: string): Promise<LocalWorkout[]>;
  put(workout: LocalWorkout): Promise<void>;
  remove(id: string): Promise<void>;
}

const STORE = 'workouts';

/** WRK-2: IndexedDB survives closing the tab and reloading (WRK-4). */
export function indexedDbStore(databaseName = 'pft'): LocalWorkoutStore {
  let opened: Promise<IDBDatabase> | undefined;

  function database(): Promise<IDBDatabase> {
    opened ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'draft.id' });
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
    all: async (owner) => (await run<LocalWorkout[]>('readonly', (store) => store.getAll())).filter((workout) => workout.owner === owner),
    put: async (workout) => {
      await run('readwrite', (store) => store.put(workout));
    },
    remove: async (id) => {
      await run('readwrite', (store) => store.delete(id));
    },
  };
}

/** For tests, and for browsers where IndexedDB is missing. */
export function memoryStore(): LocalWorkoutStore {
  const workouts = new Map<string, LocalWorkout>();
  return {
    all: async (owner) => [...workouts.values()].filter((workout) => workout.owner === owner),
    put: async (workout) => {
      workouts.set(workout.draft.id, structuredClone(workout));
    },
    remove: async (id) => {
      workouts.delete(id);
    },
  };
}
