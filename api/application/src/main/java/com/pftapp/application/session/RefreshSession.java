package com.pftapp.application.session;

import java.time.Clock;
import java.time.Instant;

/** AUT-3, AUT-4: swap a refresh token for a new session; a reused token ends every session of its user. */
public class RefreshSession {

    private final RefreshTokens refreshTokens;
    private final SessionIssuer sessions;
    private final Clock clock;

    public RefreshSession(RefreshTokens refreshTokens, SessionIssuer sessions, Clock clock) {
        this.refreshTokens = refreshTokens;
        this.sessions = sessions;
        this.clock = clock;
    }

    public Session refresh(String refreshToken) {
        if (refreshToken == null) {
            throw new SessionExpiredException();
        }
        String hash = TokenHash.of(refreshToken);
        StoredRefreshToken stored = refreshTokens.findByHash(hash).orElseThrow(SessionExpiredException::new);
        Instant now = clock.instant();
        if (stored.isExpiredAt(now)) {
            throw new SessionExpiredException();
        }
        if (!refreshTokens.markUsed(hash, now)) {
            refreshTokens.deleteAllFor(stored.userId());
            throw new SessionExpiredException();
        }
        return sessions.startFor(stored.userId());
    }
}
