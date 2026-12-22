package com.pftapp.application.stepsync;

import com.pftapp.application.account.AccountNotFoundException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.Sleep;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Step sync (docs/specs/step-sync.md) on Tuesday 1 Dec 2026, 08:00 UTC. */
class StepSyncTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);

    private final TestApplication app = new TestApplication();
    private final UserId user = signedUp("petar@mail.com");

    private UserId signedUp(String email) {
        app.signUp.signUp(email, "squat-every-day");
        return app.accounts.findByEmail(EmailAddress.parse(email).orElseThrow())
                .orElseThrow().id();
    }

    private DayLog dayOf(UserId owner, LocalDate date) {
        return app.dailyLogs.all(owner).stream().filter(log -> log.date().equals(date)).findFirst().orElseThrow();
    }

    @Test
    @DisplayName("SYNC-01, SYNC-02: a new key starts with pft_steps_ and only its hash is stored")
    void createKey() {
        String key = app.manageStepSyncKey.create(user);

        assertThat(key).matches("pft_steps_[A-Za-z0-9_-]+");
        assertThat(app.stepSyncKeys.storedHashes()).hasSize(1).doesNotContain(key);
        assertThat(app.manageStepSyncKey.status(user)).contains(new StepSyncKeyView(TestApplication.START, Optional.empty()));
    }

    @Test
    @DisplayName("SYNC-01: without a key the status is empty")
    void noKey() {
        assertThat(app.manageStepSyncKey.status(user)).isEmpty();
    }

    @Test
    @DisplayName("SYNC-01: only an existing account can make a key")
    void unknownAccount() {
        assertThatThrownBy(() -> app.manageStepSyncKey.create(new UserId(UUID.randomUUID())))
                .isInstanceOf(AccountNotFoundException.class);
    }

    @Test
    @DisplayName("SYNC-05, SYNC-06: steps without a date are saved for today and weight stays")
    void syncToday() {
        String key = app.manageStepSyncKey.create(user);
        app.dailyLogs.save(user, DayLog.emptyOn(TODAY).withWeight(94.5));

        DayLog saved = app.syncSteps.sync(key, 8123.0, Optional.empty());

        assertThat(saved).isEqualTo(new DayLog(TODAY, OptionalDouble.of(94.5), OptionalDouble.empty(),
                OptionalInt.of(8123), Sleep.NOT_LOGGED));
        assertThat(dayOf(user, TODAY)).isEqualTo(saved);
    }

    @Test
    @DisplayName("SYNC-07, SYNC-08: yesterday's steps are replaced by a later sync for the same day")
    void syncYesterdayTwice() {
        String key = app.manageStepSyncKey.create(user);
        LocalDate yesterday = TODAY.minusDays(1);

        app.syncSteps.sync(key, 7000.0, Optional.of(yesterday));
        app.syncSteps.sync(key, 9500.4, Optional.of(yesterday));

        assertThat(dayOf(user, yesterday).steps()).isEqualTo(OptionalInt.of(9500));
    }

    @Test
    @DisplayName("SYNC-07: a future day or one older than 30 days is refused")
    void dateOutOfRange() {
        String key = app.manageStepSyncKey.create(user);

        assertThatThrownBy(() -> app.syncSteps.sync(key, 100.0, Optional.of(TODAY.plusDays(1))))
                .isInstanceOf(SyncDateOutOfRangeException.class);
        assertThatThrownBy(() -> app.syncSteps.sync(key, 100.0, Optional.of(TODAY.minusDays(31))))
                .isInstanceOf(SyncDateOutOfRangeException.class);
        app.syncSteps.sync(key, 100.0, Optional.of(TODAY.minusDays(30)));
        assertThat(app.dailyLogs.all(user)).hasSize(1);
    }

    @Test
    @DisplayName("SYNC-09: steps outside 0 to 100,000 or missing are refused and nothing is saved")
    void stepsInvalid() {
        String key = app.manageStepSyncKey.create(user);

        assertThatThrownBy(() -> app.syncSteps.sync(key, 100_001.0, Optional.empty()))
                .isInstanceOf(SyncStepsInvalidException.class);
        assertThatThrownBy(() -> app.syncSteps.sync(key, null, Optional.empty()))
                .isInstanceOf(SyncStepsInvalidException.class);
        assertThat(app.dailyLogs.all(user)).isEmpty();
    }

    @Test
    @DisplayName("SYNC-10: an unknown or missing key is refused")
    void unknownKey() {
        assertThatThrownBy(() -> app.syncSteps.sync("pft_steps_guess", 100.0, Optional.empty()))
                .isInstanceOf(StepSyncKeyInvalidException.class);
        assertThatThrownBy(() -> app.syncSteps.sync(null, 100.0, Optional.empty()))
                .isInstanceOf(StepSyncKeyInvalidException.class);
    }

    @Test
    @DisplayName("SYNC-03: a new key replaces the old one, which stops working")
    void newKeyReplacesOld() {
        String old = app.manageStepSyncKey.create(user);
        app.clock.advance(Duration.ofDays(1));
        String fresh = app.manageStepSyncKey.create(user);

        assertThatThrownBy(() -> app.syncSteps.sync(old, 100.0, Optional.empty()))
                .isInstanceOf(StepSyncKeyInvalidException.class);
        app.syncSteps.sync(fresh, 100.0, Optional.empty());
        assertThat(app.stepSyncKeys.storedHashes()).hasSize(1);
        assertThat(app.manageStepSyncKey.status(user).orElseThrow().createdAt())
                .isEqualTo(TestApplication.START.plus(Duration.ofDays(1)));
    }

    @Test
    @DisplayName("SYNC-04: a revoked key stops working and the status is empty")
    void revoke() {
        String key = app.manageStepSyncKey.create(user);

        app.manageStepSyncKey.revoke(user);

        assertThatThrownBy(() -> app.syncSteps.sync(key, 100.0, Optional.empty()))
                .isInstanceOf(StepSyncKeyInvalidException.class);
        assertThat(app.manageStepSyncKey.status(user)).isEmpty();
    }

    @Test
    @DisplayName("SYNC-05: a key saves steps only for its own user")
    void ownUserOnly() {
        UserId friend = signedUp("friend@mail.com");
        app.manageStepSyncKey.create(friend);
        String key = app.manageStepSyncKey.create(user);

        app.syncSteps.sync(key, 500.0, Optional.empty());

        assertThat(app.dailyLogs.all(friend)).isEmpty();
        assertThat(app.dailyLogs.all(user)).hasSize(1);
    }

    @Test
    @DisplayName("SYNC-11a: each accepted sync records the time on the key")
    void lastUsed() {
        String key = app.manageStepSyncKey.create(user);
        app.clock.advance(Duration.ofHours(14));

        app.syncSteps.sync(key, 500.0, Optional.empty());

        Instant syncedAt = TestApplication.START.plus(Duration.ofHours(14));
        assertThat(app.manageStepSyncKey.status(user)).contains(new StepSyncKeyView(TestApplication.START, Optional.of(syncedAt)));
    }

    @Test
    @DisplayName("SYNC-11: the 31st request within an hour is refused with the time to wait")
    void rateLimited() {
        String key = app.manageStepSyncKey.create(user);
        for (int request = 0; request < 30; request++) {
            app.syncSteps.sync(key, 100.0 + request, Optional.empty());
            app.clock.advance(Duration.ofMinutes(1));
        }

        assertThatThrownBy(() -> app.syncSteps.sync(key, 999.0, Optional.empty()))
                .isInstanceOf(SyncRateLimitedException.class)
                .extracting(e -> ((SyncRateLimitedException) e).retryAfter())
                .isEqualTo(Duration.ofMinutes(30));
        assertThat(dayOf(user, TODAY).steps()).isEqualTo(OptionalInt.of(129));
    }
}
