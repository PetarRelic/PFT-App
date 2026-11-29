package com.pftapp.adapters.persistence.account;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.onboarding.JdbcAnswersStore;
import com.pftapp.application.account.EmailTakenException;
import com.pftapp.application.account.UserAccount;
import com.pftapp.application.session.StoredRefreshToken;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.onboarding.Answers;
import com.pftapp.domain.onboarding.BodyData;
import com.pftapp.domain.profile.ActivityLevel;
import com.pftapp.domain.profile.Sex;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AccountPersistenceTest {

    private static final EmailAddress EMAIL = new EmailAddress("petar@mail.com");
    private static final Instant NOW = Instant.parse("2026-12-01T08:00:00Z");

    private JdbcClient jdbc;
    private JdbcUserAccounts accounts;
    private JdbcRefreshTokens refreshTokens;
    private JdbcLoginAttempts attempts;

    @BeforeEach
    void cleanDatabase() {
        jdbc = TestDatabase.freshJdbcClient();
        accounts = new JdbcUserAccounts(jdbc);
        refreshTokens = new JdbcRefreshTokens(jdbc);
        attempts = new JdbcLoginAttempts(jdbc);
    }

    @Test
    @DisplayName("ACC-01a: a created account can be found by email and by id")
    void createsAndFinds() {
        UserAccount created = accounts.create(EMAIL, "argon2-hash", NOW);

        assertThat(accounts.findByEmail(EMAIL)).contains(created);
        assertThat(accounts.findById(created.id())).contains(created);
    }

    @Test
    @DisplayName("ACC-01b: the database refuses a second account for the same email")
    void uniqueEmail() {
        accounts.create(EMAIL, "argon2-hash", NOW);

        assertThatThrownBy(() -> accounts.create(EMAIL, "other-hash", NOW)).isInstanceOf(EmailTakenException.class);
    }

    @Test
    @DisplayName("AUT-3: a refresh token can be marked used only once")
    void markUsedOnce() {
        UserAccount account = accounts.create(EMAIL, "argon2-hash", NOW);
        refreshTokens.save(new StoredRefreshToken("hash-1", account.id(), NOW.plus(30, ChronoUnit.DAYS), Optional.empty()));

        assertThat(refreshTokens.markUsed("hash-1", NOW)).isTrue();
        assertThat(refreshTokens.markUsed("hash-1", NOW)).isFalse();
        assertThat(refreshTokens.markUsed("unknown", NOW)).isFalse();
        assertThat(refreshTokens.findByHash("hash-1").orElseThrow().usedAt()).contains(NOW);
    }

    @Test
    @DisplayName("ACC-02e, AUT-3: tokens can be deleted one at a time or all for a user")
    void deletesTokens() {
        UserAccount account = accounts.create(EMAIL, "argon2-hash", NOW);
        refreshTokens.save(new StoredRefreshToken("hash-1", account.id(), NOW.plus(30, ChronoUnit.DAYS), Optional.empty()));
        refreshTokens.save(new StoredRefreshToken("hash-2", account.id(), NOW.plus(30, ChronoUnit.DAYS), Optional.empty()));

        refreshTokens.delete("hash-1");
        assertThat(refreshTokens.findByHash("hash-1")).isEmpty();
        assertThat(refreshTokens.findByHash("hash-2")).isPresent();

        refreshTokens.deleteAllFor(account.id());
        assertThat(refreshTokens.findByHash("hash-2")).isEmpty();
    }

    @Test
    @DisplayName("ACC-02c, ACC-02d: failed logins are counted per email and cleared")
    void loginAttempts() {
        attempts.recordFailure(EMAIL, NOW.minus(40, ChronoUnit.MINUTES));
        attempts.recordFailure(EMAIL, NOW.minus(10, ChronoUnit.MINUTES));
        attempts.recordFailure(new EmailAddress("other@mail.com"), NOW);

        assertThat(attempts.failuresSince(EMAIL, NOW.minus(30, ChronoUnit.MINUTES))).containsExactly(NOW.minus(10, ChronoUnit.MINUTES));

        attempts.clear(EMAIL);
        assertThat(attempts.failuresSince(EMAIL, NOW.minus(1, ChronoUnit.DAYS))).isEmpty();
    }

    @Test
    @DisplayName("DAT-2, ACC-03a: deleting an account deletes its profile and tokens")
    void deleteCascades() {
        UserAccount account = accounts.create(EMAIL, "argon2-hash", NOW);
        refreshTokens.save(new StoredRefreshToken("hash-1", account.id(), NOW.plus(30, ChronoUnit.DAYS), Optional.empty()));
        new JdbcAnswersStore(jdbc).save(account.id(), Answers.empty()
                .withBody(new BodyData(Sex.MALE, LocalDate.of(1991, 6, 15), 180, 95, ActivityLevel.MODERATE)));
        assertThat(countRows()).isEqualTo(3);

        accounts.delete(account.id());

        assertThat(countRows()).isZero();
    }

    private long countRows() {
        return jdbc.sql("""
                SELECT (SELECT count(*) FROM user_account) + (SELECT count(*) FROM refresh_token)
                     + (SELECT count(*) FROM profile)
                """).query(Long.class).single();
    }
}
