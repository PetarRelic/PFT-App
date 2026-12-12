package com.pftapp.application.stepsync;

/** SYNC-07: the day is in the future or more than 30 days back. */
public class SyncDateOutOfRangeException extends RuntimeException {

    public SyncDateOutOfRangeException() {
        super("SYNC-07: the day is in the future or more than 30 days back.");
    }
}
