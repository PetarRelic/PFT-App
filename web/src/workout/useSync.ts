import { useCallback, useSyncExternalStore } from 'react';
import type { SyncSnapshot, SyncStatus, WorkoutSync } from './workoutSync';

export function useSyncSnapshot(sync: WorkoutSync): SyncSnapshot {
  const subscribe = useCallback((listener: () => void) => sync.subscribe(listener), [sync]);
  return useSyncExternalStore(subscribe, () => sync.snapshot());
}

export function useSyncStatus(sync: WorkoutSync, id: string): SyncStatus | undefined {
  const snapshot = useSyncSnapshot(sync);
  return snapshot.saved.has(id) ? 'saved' : snapshot.workouts.find((workout) => workout.draft.id === id)?.state;
}
