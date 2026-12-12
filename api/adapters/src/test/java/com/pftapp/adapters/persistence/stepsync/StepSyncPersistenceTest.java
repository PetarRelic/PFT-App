package com.pftapp.adapters.persistence.stepsync;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.stepsync.StepSyncKey;
import com.pftapp.domain.account.EmailAddress;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class StepSyncPersistenceTest {

    private static final Instant CREATED = Instant.parse("2026-12-12T14:00:00Z");
    private static final Instant SYNCED = Instant.parse("2026-12-12T22:00:00Z");

    private JdbcClient jdbc;
    private JdbcUserAccounts accounts;
    private JdbcStepSyncKeys keys;
    private UserId user;

    @BeforeEach
    void createUser() {
        jdbc = TestDatabase.freshJdbcClient();
        accounts = new JdbcUserAccounts(jdbc);
        keys = new JdbcStepSyncKeys(jdbc);
        user = accounts.create(new EmailAddress("petar@mail.com"), "hash", Instant.now()).id();
    }

    @Test
    @DisplayName("DAT-12, SYNC-03: a key is found by user and by hash, and a new key replaces the old one")
    void replace() {
        StepSyncKey first = new StepSyncKey(user, "hash-1", CREATED, Optional.empty());
        StepSyncKey second = new StepSyncKey(user, "hash-2", SYNCED, Optional.empty());

        keys.replace(first);
        assertThat(keys.findFor(user)).contains(first);
        assertThat(keys.findByHash("hash-1")).contains(first);

        keys.replace(second);
        assertThat(keys.findFor(user)).contains(second);
        assertThat(keys.findByHash("hash-1")).isEmpty();
    }

    @Test
    @DisplayName("SYNC-11a: marking a key used stores the time")
    void markUsed() {
        keys.replace(new StepSyncKey(user, "hash-1", CREATED, Optional.empty()));

        keys.markUsed("hash-1", SYNCED);

        assertThat(keys.findFor(user)).contains(new StepSyncKey(user, "hash-1", CREATED, Optional.of(SYNCED)));
    }

    @Test
    @DisplayName("SYNC-04, DAT-12: a key is deleted on revoke and with the account (DAT-2)")
    void deleted() {
        keys.replace(new StepSyncKey(user, "hash-1", CREATED, Optional.empty()));
        keys.deleteFor(user);
        assertThat(keys.findFor(user)).isEmpty();

        keys.replace(new StepSyncKey(user, "hash-2", CREATED, Optional.empty()));
        accounts.delete(user);
        assertThat(keys.findByHash("hash-2")).isEmpty();
    }
}
