package com.pftapp.adapters.persistence.progress;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.progress.PlanChange;
import com.pftapp.application.progress.PlanChangeKind;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.progress.DayLog;
import com.pftapp.domain.progress.Sleep;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.time.LocalDate;
import java.util.OptionalDouble;
import java.util.OptionalInt;

import static org.assertj.core.api.Assertions.assertThat;

class ProgressPersistenceTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);
    private static final Instant ANSWERED = Instant.parse("2026-12-01T18:30:00Z");

    private JdbcClient jdbc;
    private JdbcUserAccounts accounts;
    private UserId user;

    @BeforeEach
    void createUser() {
        jdbc = TestDatabase.freshJdbcClient();
        accounts = new JdbcUserAccounts(jdbc);
        user = accounts.create(new EmailAddress("petar@mail.com"), "hash", Instant.now()).id();
    }

    @Test
    @DisplayName("LOG-1, DAT-6: a day is saved, replaced with values left out removed, read oldest first and deleted")
    void dailyLogs() {
        JdbcDailyLogs logs = new JdbcDailyLogs(jdbc);
        DayLog full = new DayLog(DAY, OptionalDouble.of(94.5), OptionalDouble.of(99.5), OptionalInt.of(8123),
                Sleep.of(7.25, 4));
        DayLog weightOnly = new DayLog(DAY, OptionalDouble.of(94.4), OptionalDouble.empty(), OptionalInt.empty(), Sleep.NOT_LOGGED);
        DayLog earlier = new DayLog(DAY.minusDays(1), OptionalDouble.empty(), OptionalDouble.empty(), OptionalInt.of(0), Sleep.NOT_LOGGED);

        logs.save(user, full);
        assertThat(logs.all(user)).containsExactly(full);
        logs.save(user, weightOnly);
        logs.save(user, earlier);
        assertThat(logs.all(user)).containsExactly(earlier, weightOnly);

        logs.delete(user, DAY);
        assertThat(logs.all(user)).containsExactly(earlier);
    }

    @Test
    @DisplayName("LOG-5: logs and plan changes go with the account (DAT-2)")
    void deletedWithAccount() {
        new JdbcDailyLogs(jdbc).save(user, new DayLog(DAY, OptionalDouble.of(90), OptionalDouble.empty(),
                OptionalInt.empty(), Sleep.NOT_LOGGED));
        new JdbcPlanChanges(jdbc).save(user, new PlanChange(DAY, PlanChangeKind.SUGGESTION, -100, 0, OptionalDouble.empty(), true,
                ANSWERED));

        accounts.delete(user);

        assertThat(jdbc.sql("SELECT count(*) FROM daily_log").query(Long.class).single()).isZero();
        assertThat(jdbc.sql("SELECT count(*) FROM plan_change").query(Long.class).single()).isZero();
    }

    @Test
    @DisplayName("DAT-6: plan changes are read back in the order they were answered")
    void planChanges() {
        JdbcPlanChanges changes = new JdbcPlanChanges(jdbc);
        PlanChange weight = new PlanChange(DAY.minusWeeks(1), PlanChangeKind.NEW_WEIGHT, 0, 0, OptionalDouble.of(92.9), true,
                ANSWERED.minusSeconds(60));
        PlanChange steps = new PlanChange(DAY.minusWeeks(1), PlanChangeKind.SUGGESTION, 0, 1500, OptionalDouble.empty(), false,
                ANSWERED);

        changes.save(user, steps);
        changes.save(user, weight);

        assertThat(changes.all(user)).containsExactly(weight, steps);
    }

    @Test
    @DisplayName("DAT-14, SLP-01b: a day can hold only sleep, and only one of its two values")
    void onlySleep() {
        JdbcDailyLogs logs = new JdbcDailyLogs(jdbc);
        DayLog hoursOnly = DayLog.emptyOn(DAY.minusDays(1)).withSleep(new Sleep(OptionalDouble.of(6.75), OptionalInt.empty()));
        DayLog qualityOnly = DayLog.emptyOn(DAY).withSleep(new Sleep(OptionalDouble.empty(), OptionalInt.of(2)));

        logs.save(user, hoursOnly);
        logs.save(user, qualityOnly);

        assertThat(logs.all(user)).containsExactly(hoursOnly, qualityOnly);
    }
}
