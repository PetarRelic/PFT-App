package com.pftapp.adapters.rest;

import com.pftapp.application.account.UserId;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.UUID;

/** The caller, from the subject of the verified access token (AUT-5). */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static UserId of(Jwt accessToken) {
        return new UserId(UUID.fromString(accessToken.getSubject()));
    }
}
