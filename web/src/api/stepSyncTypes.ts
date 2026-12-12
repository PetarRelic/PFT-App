/** UI-11: whether I have a step sync key, never the key itself (contract StepSyncKeyStatus). */
export interface StepSyncKeyStatus {
  exists: boolean;
  createdAt?: string;
  lastUsedAt?: string;
}

/** SYNC-01: a new key, shown once. */
export interface NewStepSyncKey {
  key: string;
  createdAt: string;
}
