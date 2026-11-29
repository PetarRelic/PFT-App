package com.pftapp.adapters.security;

import com.pftapp.application.session.TokenGenerator;

import java.security.SecureRandom;
import java.util.Base64;

/** 256 random bits, URL-safe, for refresh tokens (AUT-2). */
public class SecureRandomTokenGenerator implements TokenGenerator {

    private static final int TOKEN_BYTES = 32;

    private final SecureRandom random = new SecureRandom();

    @Override
    public String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
