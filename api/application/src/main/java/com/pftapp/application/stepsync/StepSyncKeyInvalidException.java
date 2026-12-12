package com.pftapp.application.stepsync;

/** SYNC-10: a missing, unknown, revoked or replaced key. */
public class StepSyncKeyInvalidException extends RuntimeException {

    public StepSyncKeyInvalidException() {
        super("SYNC-10: a missing, unknown, revoked or replaced key.");
    }
}
