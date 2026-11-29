package com.pftapp.application.session;

/** ACC-02e: end this device's session. Other devices stay logged in. */
public class LogOut {

    private final RefreshTokens refreshTokens;

    public LogOut(RefreshTokens refreshTokens) {
        this.refreshTokens = refreshTokens;
    }

    public void logOut(String refreshToken) {
        if (refreshToken != null) {
            refreshTokens.delete(TokenHash.of(refreshToken));
        }
    }
}
