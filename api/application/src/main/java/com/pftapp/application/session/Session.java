package com.pftapp.application.session;

import java.time.Duration;
import java.time.Instant;

/** A logged-in session: a short-lived access token (AUT-1) and a refresh token (AUT-2). */
public record Session(String accessToken, Duration accessTokenLifetime, String refreshToken, Instant refreshTokenExpiresAt) {
}
