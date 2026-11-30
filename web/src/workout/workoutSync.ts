import { ApiError } from '../api/ApiError';
import type { Workout, WorkoutRequest } from '../api/gymTypes';
import { toRequest, type WorkoutDraft } from './draft';
import type { LocalWorkout, LocalWorkoutStore } from './localWorkouts';

export type SyncStatus = LocalWorkout['state'] | 'saved';

export interface SyncSnapshot {
  workouts: LocalWorkout[];
  /** Workouts the server took in this visit; they are no longer kept on the phone. */
  saved: ReadonlySet<string>;
}

type SaveWorkout = (id: string, request: WorkoutRequest) => Promise<Workout>;

/**
 * WRK-2 to WRK-5: keeps workouts on the phone and sends the finished ones. A send that gets no answer, or a
 * server or session error, is tried again later; any other refusal is kept with its reason.
 */
export class WorkoutSync {
  private workouts = new Map<string, LocalWorkout>();
  private saved = new Set<string>();
  private sending = new Set<string>();
  private listeners = new Set<() => void>();
  private current: SyncSnapshot = { workouts: [], saved: new Set() };

  constructor(
    private readonly store: LocalWorkoutStore,
    private readonly save: SaveWorkout,
    private readonly owner: string,
  ) {}

  async load(): Promise<void> {
    const kept = await this.store.all(this.owner);
    this.workouts = new Map(kept.map((workout) => [workout.draft.id, workout]));
    this.changed();
  }

  async keep(draft: WorkoutDraft): Promise<void> {
    await this.put({ owner: this.owner, state: 'open', draft });
  }

  async finish(draft: WorkoutDraft, finishedAt: string): Promise<void> {
    await this.put({ owner: this.owner, state: 'pending', draft, finishedAt });
    await this.send(draft.id);
  }

  async syncPending(): Promise<void> {
    const pending = [...this.workouts.values()].filter((workout) => workout.state === 'pending');
    await Promise.all(pending.map((workout) => this.send(workout.draft.id)));
  }

  async discard(id: string): Promise<void> {
    await this.store.remove(id);
    this.workouts.delete(id);
    this.changed();
  }

  status(id: string): SyncStatus | undefined {
    return this.saved.has(id) ? 'saved' : this.workouts.get(id)?.state;
  }

  snapshot(): SyncSnapshot {
    return this.current;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private async send(id: string): Promise<void> {
    const workout = this.workouts.get(id);
    if (!workout || workout.state !== 'pending' || !workout.finishedAt || this.sending.has(id)) {
      return;
    }
    this.sending.add(id);
    try {
      await this.save(id, toRequest(workout.draft, workout.finishedAt));
      await this.store.remove(id);
      this.workouts.delete(id);
      this.saved.add(id);
      this.changed();
    } catch (error) {
      if (!isWorthRetrying(error)) {
        const { code, errors } = error as ApiError;
        await this.put({ ...workout, state: 'refused', problem: { code, errors } });
      }
    } finally {
      this.sending.delete(id);
    }
  }

  private async put(workout: LocalWorkout): Promise<void> {
    await this.store.put(workout);
    this.workouts.set(workout.draft.id, workout);
    this.saved.delete(workout.draft.id);
    this.changed();
  }

  private changed(): void {
    this.current = { workouts: [...this.workouts.values()], saved: new Set(this.saved) };
    this.listeners.forEach((listener) => listener());
  }
}

/** No answer, a server error, or a session that must be renewed: the workout itself may be fine. */
function isWorthRetrying(error: unknown): boolean {
  return !(error instanceof ApiError) || error.code === 'NETWORK' || error.status === 401 || error.status >= 500;
}
