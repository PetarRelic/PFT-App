package com.pftapp.application.session;

import com.pftapp.application.account.UserId;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/** Starts a session: a 15 minute access token and a 30 day refresh token (AUT-1, AUT-2). */
public class SessionIssuer {

    static final Duration ACCESS_TOKEN_LIFETIME = Duration.ofMinutes(15);
    static final Duration REFRESH_TOKEN_LIFETIME = Duration.ofDays(30);

    private final AccessTokenIssuer accessTokens;
    private final TokenGenerator tokenGenerator;
    private final RefreshTokens refreshTokens;
    private final Clock clock;

    public SessionIssuer(AccessTokenIssuer accessTokens, TokenGenerator tokenGenerator, RefreshTokens refreshTokens, Clock clock) {
        this.accessTokens = accessTokens;
        this.tokenGenerator = tokenGenerator;
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    public Session startFor(UserId userId) {
        Instant now = clock.instant();
        String refreshToken = tokenGenerator.newToken();
        Instant refreshExpiresAt = now.plus(REFRESH_TOKEN_LIFETIME);
        refreshTokens.save(new StoredRefreshToken(TokenHash.of(refreshToken), userId, refreshExpiresAt, Optional.empty()));
        String accessToken = accessTokens.issue(userId, now, now.plus(ACCESS_TOKEN_LIFETIME));
        return new Session(accessToken, ACCESS_TOKEN_LIFETIME, refreshToken, refreshExpiresAt);
    }
}
