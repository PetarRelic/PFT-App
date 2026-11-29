package com.pftapp.application.testing;

import com.pftapp.application.account.UserId;
import com.pftapp.application.session.AccessTokenIssuer;
import com.pftapp.application.session.TokenGenerator;

import java.time.Instant;

/** Test double for random refresh tokens and signed access tokens: predictable strings. */
public class SequentialTokens implements TokenGenerator, AccessTokenIssuer {

    private int next = 1;

    @Override
    public String newToken() {
        return "refresh-" + next++;
    }

    @Override
    public String issue(UserId userId, Instant issuedAt, Instant expiresAt) {
        return "access:" + userId.value() + ":" + expiresAt;
    }
}
