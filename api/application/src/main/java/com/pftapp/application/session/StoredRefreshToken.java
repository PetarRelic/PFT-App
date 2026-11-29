package com.pftapp.application.session;

import com.pftapp.application.account.UserId;

import java.time.Instant;
import java.util.Optional;

/** A refresh token as the server keeps it: only its hash (AUT-2). */
public record StoredRefreshToken(String hash, UserId userId, Instant expiresAt, Optional<Instant> usedAt) {

    public StoredRefreshToken usedAt(Instant at) {
        return new StoredRefreshToken(hash, userId, expiresAt, Optional.of(at));
    }

    public boolean isExpiredAt(Instant now) {
        return !now.isBefore(expiresAt);
    }
}
