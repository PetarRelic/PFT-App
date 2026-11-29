package com.pftapp.application.session;

/** AUT-3, AUT-4: the refresh token is missing, unknown, expired or reused. */
public class SessionExpiredException extends RuntimeException {

    public SessionExpiredException() {
        super("SessionExpired");
    }
}
