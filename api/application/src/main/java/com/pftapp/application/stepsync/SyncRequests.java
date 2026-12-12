package com.pftapp.application.stepsync;

import java.time.Instant;
import java.util.List;

/** Port: the recent requests of each step sync key, for the hourly limit (SYNC-11). */
public interface SyncRequests {

    List<Instant> since(String keyHash, Instant from);

    void record(String keyHash, Instant at);
}
