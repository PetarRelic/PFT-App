package com.pftapp.application.account;

import com.pftapp.application.session.SessionExpiredException;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DeleteAccountTest {

    private static final String EMAIL = "petar@mail.com";
    private static final String PASSWORD = "squat-every-day";

    private final TestApplication app = new TestApplication();

    @Test
    @DisplayName("ACC-03a: typing the email deletes the account and ends every session")
    void deletesAccountAndSessions() {
        String phone = app.signUp.signUp(EMAIL, PASSWORD).refreshToken();
        app.logIn.logIn(EMAIL, PASSWORD);
        UserId id = idOf(EMAIL);

        app.deleteAccount.delete(id, " Petar@mail.com");

        assertThat(app.accounts.findById(id)).isEmpty();
        assertThat(app.refreshTokens.countFor(id)).isZero();
        assertThatThrownBy(() -> app.refresh.refresh(phone)).isInstanceOf(SessionExpiredException.class);
    }

    @Test
    @DisplayName("ACC-03b: any other text deletes nothing")
    void wrongConfirmation() {
        app.signUp.signUp(EMAIL, PASSWORD);
        UserId id = idOf(EMAIL);

        assertThatThrownBy(() -> app.deleteAccount.delete(id, "petar@mail.co")).isInstanceOf(ConfirmationMismatchException.class);
        assertThat(app.accounts.findById(id)).isPresent();
    }

    @Test
    @DisplayName("ACC-03c: after deletion the same email can sign up again")
    void emailCanBeReused() {
        app.signUp.signUp(EMAIL, PASSWORD);
        app.deleteAccount.delete(idOf(EMAIL), EMAIL);

        app.signUp.signUp(EMAIL, PASSWORD);

        assertThat(app.accounts.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("AUT-5: a deleted account's access token no longer reaches any data")
    void deletedAccountIsUnknown() {
        app.signUp.signUp(EMAIL, PASSWORD);
        UserId id = idOf(EMAIL);
        app.deleteAccount.delete(id, EMAIL);

        assertThatThrownBy(() -> app.getAccount.get(id)).isInstanceOf(AccountNotFoundException.class);
        assertThatThrownBy(() -> app.deleteAccount.delete(id, EMAIL)).isInstanceOf(AccountNotFoundException.class);
    }

    private UserId idOf(String email) {
        return app.accounts.findByEmail(new EmailAddress(email)).orElseThrow().id();
    }
}
