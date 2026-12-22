package com.pftapp.application.testing;

import com.pftapp.application.account.Entitlement;
import com.pftapp.application.account.Entitlements;
import com.pftapp.application.account.GrantedEntitlement;
import com.pftapp.application.account.UserId;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class InMemoryEntitlements implements Entitlements {

    private final Map<UserId, List<GrantedEntitlement>> granted = new HashMap<>();

    public void grant(UserId userId, Entitlement entitlement, Instant at) {
        granted.put(userId, List.of(new GrantedEntitlement(entitlement, at)));
    }

    public void revokeAll(UserId userId) {
        granted.remove(userId);
    }

    @Override
    public List<GrantedEntitlement> of(UserId userId) {
        return granted.getOrDefault(userId, List.of());
    }
}
