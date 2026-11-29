package com.pftapp.app;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtSecretTest {

    @Test
    @DisplayName("AUT-7: a configured secret shorter than 32 bytes stops the API from starting")
    void refusesShortSecret() {
        assertThatThrownBy(() -> JwtSecret.from("too-short")).isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32");
    }

    @Test
    @DisplayName("AUT-7: a secret of 32 bytes is used as the HS256 key")
    void usesConfiguredSecret() {
        assertThat(JwtSecret.from("a".repeat(32)).getEncoded()).hasSize(32);
    }

    @Test
    @DisplayName("AUT-7: without a secret (local runs) a random 32 byte key is made")
    void randomWithoutSecret() {
        assertThat(JwtSecret.from("").getEncoded()).hasSize(32).isNotEqualTo(JwtSecret.from(null).getEncoded());
    }
}
