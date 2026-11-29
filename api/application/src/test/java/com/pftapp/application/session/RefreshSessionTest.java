package com.pftapp.application.session;

import com.pftapp.application.testing.TestApplication;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RefreshSessionTest {

    private final TestApplication app = new TestApplication();

    @Test
    @DisplayName("AUT-1, AUT-2: a session has a 15 minute access token and a 30 day refresh token")
    void lifetimes() {
        Session session = app.signUp.signUp("petar@mail.com", "squat-every-day");

        assertThat(session.accessTokenLifetime()).isEqualTo(Duration.ofMinutes(15));
        assertThat(session.refreshTokenExpiresAt()).isEqualTo(TestApplication.START.plus(Duration.ofDays(30)));
    }

    @Test
    @DisplayName("AUT-2: the server stores only a hash of the refresh token")
    void storesHashOnly() {
        Session session = app.signUp.signUp("petar@mail.com", "squat-every-day");

        assertThat(app.refreshTokens.findByHash(session.refreshToken())).isEmpty();
        assertThat(app.refreshTokens.findByHash(TokenHash.of(session.refreshToken()))).isPresent();
    }

    @Test
    @DisplayName("AUT-3, AUT-4: a refresh returns a new session and a new refresh token")
    void rotates() {
        Session first = app.signUp.signUp("petar@mail.com", "squat-every-day");
        app.clock.advance(Duration.ofDays(29));

        Session second = app.refresh.refresh(first.refreshToken());

        assertThat(second.refreshToken()).isNotEqualTo(first.refreshToken());
        assertThat(second.accessToken()).startsWith("access:");
    }

    @Test
    @DisplayName("AUT-3: reusing an old refresh token ends every session of that user")
    void reuseEndsEverySession() {
        Session first = app.signUp.signUp("petar@mail.com", "squat-every-day");
        Session second = app.refresh.refresh(first.refreshToken());

        assertThatThrownBy(() -> app.refresh.refresh(first.refreshToken())).isInstanceOf(SessionExpiredException.class);
        assertThatThrownBy(() -> app.refresh.refresh(second.refreshToken())).isInstanceOf(SessionExpiredException.class);
    }

    @Test
    @DisplayName("AUT-4: a refresh token older than 30 days no longer works")
    void expires() {
        Session session = app.signUp.signUp("petar@mail.com", "squat-every-day");
        app.clock.advance(Duration.ofDays(30));

        assertThatThrownBy(() -> app.refresh.refresh(session.refreshToken())).isInstanceOf(SessionExpiredException.class);
    }

    @Test
    @DisplayName("AUT-4: a missing or unknown refresh token is refused")
    void unknownToken() {
        assertThatThrownBy(() -> app.refresh.refresh(null)).isInstanceOf(SessionExpiredException.class);
        assertThatThrownBy(() -> app.refresh.refresh("made-up")).isInstanceOf(SessionExpiredException.class);
    }

    @Test
    @DisplayName("ACC-02e: logging out ends this device's session only")
    void logOutEndsOneSession() {
        Session phone = app.signUp.signUp("petar@mail.com", "squat-every-day");
        Session laptop = app.logIn.logIn("petar@mail.com", "squat-every-day");

        app.logOut.logOut(phone.refreshToken());

        assertThatThrownBy(() -> app.refresh.refresh(phone.refreshToken())).isInstanceOf(SessionExpiredException.class);
        assertThat(app.refresh.refresh(laptop.refreshToken()).accessToken()).startsWith("access:");
    }

    @Test
    @DisplayName("ACC-02e: logging out without a refresh token does nothing")
    void logOutWithoutToken() {
        app.logOut.logOut(null);
    }
}
