package com.pftapp.adapters.rest.auth;

import com.pftapp.application.session.Session;

public record SessionResponse(String accessToken, long expiresInSeconds) {

    static SessionResponse from(Session session) {
        return new SessionResponse(session.accessToken(), session.accessTokenLifetime().toSeconds());
    }
}
