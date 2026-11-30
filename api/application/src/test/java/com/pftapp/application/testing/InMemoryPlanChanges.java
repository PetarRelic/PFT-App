package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.PlanChange;
import com.pftapp.application.progress.PlanChangeStore;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class InMemoryPlanChanges implements PlanChangeStore {

    private final Map<UserId, List<PlanChange>> changes = new HashMap<>();

    @Override
    public List<PlanChange> all(UserId userId) {
        return List.copyOf(changes.getOrDefault(userId, List.of()));
    }

    @Override
    public void save(UserId userId, PlanChange change) {
        changes.computeIfAbsent(userId, id -> new ArrayList<>()).add(change);
    }
}
