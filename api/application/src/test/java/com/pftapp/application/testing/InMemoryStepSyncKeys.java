package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.stepsync.StepSyncKey;
import com.pftapp.application.stepsync.StepSyncKeys;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public class InMemoryStepSyncKeys implements StepSyncKeys {

    private final Map<UserId, StepSyncKey> keys = new HashMap<>();

    @Override
    public Optional<StepSyncKey> findFor(UserId userId) {
        return Optional.ofNullable(keys.get(userId));
    }

    @Override
    public Optional<StepSyncKey> findByHash(String keyHash) {
        return keys.values().stream().filter(key -> key.keyHash().equals(keyHash)).findFirst();
    }

    @Override
    public void replace(StepSyncKey key) {
        keys.put(key.userId(), key);
    }

    @Override
    public void deleteFor(UserId userId) {
        keys.remove(userId);
    }

    @Override
    public void markUsed(String keyHash, Instant at) {
        findByHash(keyHash).ifPresent(key -> keys.put(key.userId(), key.usedAt(at)));
    }

    public Set<String> storedHashes() {
        return Set.copyOf(keys.values().stream().map(StepSyncKey::keyHash).toList());
    }
}
