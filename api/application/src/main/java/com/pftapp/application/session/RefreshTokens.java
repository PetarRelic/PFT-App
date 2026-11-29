package com.pftapp.application.session;

import com.pftapp.application.account.UserId;

import java.time.Instant;
import java.util.Optional;

/** Port: stored refresh tokens. */
public interface RefreshTokens {

    void save(StoredRefreshToken token);

    Optional<StoredRefreshToken> findByHash(String hash);

    /** Marks the token used; false when it was already used or is unknown (AUT-3). */
    boolean markUsed(String hash, Instant at);

    void delete(String hash);

    void deleteAllFor(UserId userId);
}
