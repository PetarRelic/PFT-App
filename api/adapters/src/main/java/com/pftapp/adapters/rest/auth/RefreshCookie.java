package com.pftapp.adapters.rest.auth;

import com.pftapp.application.session.Session;
import org.springframework.http.ResponseCookie;

import java.time.Clock;
import java.time.Duration;

/** AUT-2: the refresh token travels only in an HttpOnly, Secure, SameSite=Strict cookie. */
public final class RefreshCookie {

    public static final String NAME = "pft_refresh";
    private static final String PATH = "/api/auth";

    private RefreshCookie() {
    }

    public static String carrying(Session session, Clock clock) {
        Duration maxAge = Duration.between(clock.instant(), session.refreshTokenExpiresAt());
        return base(session.refreshToken()).maxAge(maxAge).build().toString();
    }

    public static String cleared() {
        return base("").maxAge(Duration.ZERO).build().toString();
    }

    private static ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(NAME, value).httpOnly(true).secure(true).sameSite("Strict").path(PATH);
    }
}
