package com.pftapp.application.stepsync;

/** SYNC-09: steps missing, not a number, or outside 0 to 100,000. */
public class SyncStepsInvalidException extends RuntimeException {

    public SyncStepsInvalidException() {
        super("SYNC-09: steps missing, not a number, or outside 0 to 100,000.");
    }
}
