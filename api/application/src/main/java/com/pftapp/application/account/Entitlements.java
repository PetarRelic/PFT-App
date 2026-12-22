package com.pftapp.application.account;

import java.util.List;

/** Port: the paid features of each account. Read only: they are set by hand for now (ENT-3). */
public interface Entitlements {

    /** ENT-1: empty for a new account. */
    List<GrantedEntitlement> of(UserId userId);

    default boolean has(UserId userId, Entitlement entitlement) {
        return of(userId).stream().anyMatch(granted -> granted.entitlement() == entitlement);
    }
}
