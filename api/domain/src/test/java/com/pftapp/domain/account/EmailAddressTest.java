package com.pftapp.domain.account;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class EmailAddressTest {

    @Test
    @DisplayName("ACC-01d: emails are trimmed and compared without case")
    void normalisesCaseAndSpaces() {
        assertThat(EmailAddress.parse("  Petar@Mail.com ")).contains(new EmailAddress("petar@mail.com"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "petar", "petar@", "@mail.com", "petar@mail", "petar@mail.", "pe tar@mail.com", "a@b@mail.com"})
    @DisplayName("ACC-01e: an email without an @ and a dot after it is refused")
    void refusesInvalidEmail(String raw) {
        assertThat(EmailAddress.parse(raw)).isEmpty();
    }

    @Test
    @DisplayName("ACC-01e: a null email is refused")
    void refusesNull() {
        assertThat(EmailAddress.parse(null)).isEmpty();
    }

    @Test
    @DisplayName("ACC-01e: an ordinary email is accepted")
    void acceptsOrdinaryEmail() {
        assertThat(EmailAddress.parse("friend.one+gym@example.rs")).contains(new EmailAddress("friend.one+gym@example.rs"));
    }

    @Test
    @DisplayName("ACC-03b: confirmation matches the email the same way sign-up does")
    void confirmationUsesSameNormalisation() {
        EmailAddress email = new EmailAddress("petar@mail.com");

        assertThat(email.isConfirmedBy(" PETAR@mail.com")).isTrue();
        assertThat(email.isConfirmedBy("petar@mail.co")).isFalse();
        assertThat(email.isConfirmedBy(null)).isFalse();
    }
}
