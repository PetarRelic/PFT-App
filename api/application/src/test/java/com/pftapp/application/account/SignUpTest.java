package com.pftapp.application.account;

import com.pftapp.application.session.Session;
import com.pftapp.application.testing.TestApplication;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SignUpTest {

    private static final String PASSWORD = "squat-every-day";

    private final TestApplication app = new TestApplication();

    @Test
    @DisplayName("ACC-01a: a new email and a valid password create an account and log it in")
    void createsAccountAndSession() {
        Session session = app.signUp.signUp("petar@mail.com", PASSWORD);

        UserAccount account = app.accounts.findByEmail(new com.pftapp.domain.account.EmailAddress("petar@mail.com")).orElseThrow();
        assertThat(session.accessToken()).startsWith("access:" + account.id().value());
        assertThat(session.refreshToken()).isNotBlank();
        assertThat(app.refreshTokens.countFor(account.id())).isEqualTo(1);
    }

    @Test
    @DisplayName("ACC-01f: only the password hash is stored")
    void storesOnlyTheHash() {
        app.signUp.signUp("petar@mail.com", PASSWORD);

        UserAccount account = app.accounts.findByEmail(new com.pftapp.domain.account.EmailAddress("petar@mail.com")).orElseThrow();
        assertThat(account.passwordHash()).isEqualTo("hashed:" + PASSWORD);
    }

    @Test
    @DisplayName("ACC-01b: an email that already has an account is refused")
    void refusesTakenEmail() {
        app.signUp.signUp("petar@mail.com", PASSWORD);

        assertThatThrownBy(() -> app.signUp.signUp("petar@mail.com", "another-password")).isInstanceOf(EmailTakenException.class);
        assertThat(app.accounts.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("ACC-01d: the same email in other case and with spaces is the same account")
    void sameEmailInOtherCase() {
        app.signUp.signUp("petar@mail.com", PASSWORD);

        assertThatThrownBy(() -> app.signUp.signUp(" Petar@Mail.com ", PASSWORD)).isInstanceOf(EmailTakenException.class);
    }

    @Test
    @DisplayName("ACC-01c, ACC-01e: a short password and a bad email are reported together and nothing is created")
    void reportsAllInputProblems() {
        assertThatThrownBy(() -> app.signUp.signUp("petar", "short"))
                .isInstanceOfSatisfying(InvalidInputException.class, error -> assertThat(error.problems())
                        .containsExactly(InputProblem.format("email"), InputProblem.length("password", 10, 128)));
        assertThat(app.accounts.count()).isZero();
    }
}
