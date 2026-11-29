package com.pftapp.domain.account;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PasswordPolicyTest {

    private final PasswordPolicy policy = new PasswordPolicy();

    @Test
    @DisplayName("ACC-01a: passwords of 10 and 128 characters are allowed")
    void allowsBoundaries() {
        assertThat(policy.allows("a".repeat(10))).isTrue();
        assertThat(policy.allows("a".repeat(128))).isTrue();
    }

    @Test
    @DisplayName("ACC-01c: passwords of 9 or 129 characters are refused")
    void refusesOutsideBoundaries() {
        assertThat(policy.allows("a".repeat(9))).isFalse();
        assertThat(policy.allows("a".repeat(129))).isFalse();
        assertThat(policy.allows(null)).isFalse();
    }

    @Test
    @DisplayName("ACC-01c: length counts characters, so an emoji counts once")
    void countsCharactersNotCodeUnits() {
        assertThat(policy.allows("💪".repeat(10))).isTrue();
        assertThat(policy.allows("💪".repeat(5))).isFalse();
    }

    @Test
    @DisplayName("ACC-01c: the allowed length is 10 to 128")
    void exposesLimits() {
        assertThat(PasswordPolicy.MIN_LENGTH).isEqualTo(10);
        assertThat(PasswordPolicy.MAX_LENGTH).isEqualTo(128);
    }
}
