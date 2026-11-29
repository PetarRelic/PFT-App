package com.pftapp.application.session;

import com.pftapp.application.account.UserId;

import java.time.Instant;

/** Port: signs access tokens (AUT-1). */
public interface AccessTokenIssuer {

    String issue(UserId userId, Instant issuedAt, Instant expiresAt);
}
