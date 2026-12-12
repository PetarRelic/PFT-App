package com.pftapp.application.stepsync;

import com.pftapp.domain.stepsync.SyncThrottle;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * SYNC-11: recent requests kept in memory, which is enough for the one API instance.
 * A restart forgets them, which at worst allows one extra hour of requests.
 */
public class InMemorySyncRequests implements SyncRequests {

    private final Map<String, Deque<Instant>> requests = new ConcurrentHashMap<>();

    @Override
    public List<Instant> since(String keyHash, Instant from) {
        Deque<Instant> keyRequests = requests.get(keyHash);
        if (keyRequests == null) {
            return List.of();
        }
        synchronized (keyRequests) {
            return keyRequests.stream().filter(request -> !request.isBefore(from)).toList();
        }
    }

    @Override
    public void record(String keyHash, Instant at) {
        Deque<Instant> keyRequests = requests.computeIfAbsent(keyHash, hash -> new ArrayDeque<>());
        synchronized (keyRequests) {
            keyRequests.addLast(at);
            while (!keyRequests.isEmpty() && keyRequests.peekFirst().isBefore(at.minus(SyncThrottle.WINDOW))) {
                keyRequests.removeFirst();
            }
        }
    }
}
