package com.pftapp.application.account;

import com.pftapp.application.session.Session;
import com.pftapp.application.testing.TestApplication;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LogInTest {

    private static final String EMAIL = "petar@mail.com";
    private static final String PASSWORD = "squat-every-day";

    private final TestApplication app = new TestApplication();

    @BeforeEach
    void signUp() {
        app.signUp.signUp(EMAIL, PASSWORD);
    }

    @Test
    @DisplayName("ACC-02a: valid credentials log in")
    void logsIn() {
        Session session = app.logIn.logIn(" PETAR@mail.com", PASSWORD);

        assertThat(session.accessToken()).startsWith("access:");
    }

    @Test
    @DisplayName("ACC-02b: a wrong password is refused with the generic error")
    void wrongPassword() {
        assertThatThrownBy(() -> app.logIn.logIn(EMAIL, "wrong-password")).isInstanceOf(BadCredentialsException.class);
    }

    @Test
    @DisplayName("ACC-02b: an unknown email gets the same error and still checks a password hash")
    void unknownEmailChecksAHashToo() {
        int checksBefore = app.hasher.checkedHashes().size();

        assertThatThrownBy(() -> app.logIn.logIn("nobody@mail.com", PASSWORD)).isInstanceOf(BadCredentialsException.class);
        assertThat(app.hasher.checkedHashes()).hasSize(checksBefore + 1);
    }

    @Test
    @DisplayName("ACC-02b: an email that is not valid gets the same error")
    void invalidEmail() {
        assertThatThrownBy(() -> app.logIn.logIn("not-an-email", PASSWORD)).isInstanceOf(BadCredentialsException.class);
    }

    @Test
    @DisplayName("ACC-02c: after 5 failures in 15 minutes even the right password is refused for 15 minutes")
    void blocksAfterFiveFailures() {
        failFiveTimesOneMinuteApart();

        assertThatThrownBy(() -> app.logIn.logIn(EMAIL, PASSWORD))
                .isInstanceOfSatisfying(TooManyAttemptsException.class,
                        error -> assertThat(error.retryAfter()).isEqualTo(Duration.ofMinutes(15)));
    }

    @Test
    @DisplayName("ACC-02c: the block ends 15 minutes after the last failure")
    void blockEnds() {
        failFiveTimesOneMinuteApart();
        app.clock.advance(Duration.ofMinutes(15));

        assertThat(app.logIn.logIn(EMAIL, PASSWORD).accessToken()).startsWith("access:");
    }

    @Test
    @DisplayName("ACC-02d: a successful login clears the failed attempts")
    void successClearsFailures() {
        IntStream.range(0, 4).forEach(i -> failOnce());
        app.logIn.logIn(EMAIL, PASSWORD);
        failOnce();

        assertThat(app.logIn.logIn(EMAIL, PASSWORD).accessToken()).startsWith("access:");
    }

    private void failFiveTimesOneMinuteApart() {
        IntStream.range(0, 5).forEach(i -> {
            failOnce();
            app.clock.advance(Duration.ofMinutes(1));
        });
        app.clock.advance(Duration.ofMinutes(-1));
    }

    private void failOnce() {
        assertThatThrownBy(() -> app.logIn.logIn(EMAIL, "wrong-password")).isInstanceOf(BadCredentialsException.class);
    }
}
