package com.pftapp.application.account;

import java.time.Instant;

/** ENT-1: a paid feature and when it was switched on. */
public record GrantedEntitlement(Entitlement entitlement, Instant grantedAt) {
}
