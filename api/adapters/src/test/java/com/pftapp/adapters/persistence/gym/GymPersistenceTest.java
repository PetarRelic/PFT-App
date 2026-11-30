package com.pftapp.adapters.persistence.gym;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.gym.OwnExercise;
import com.pftapp.application.gym.TrainingSchedule;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.Workout;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class GymPersistenceTest {

    private static final Instant FINISHED = Instant.parse("2026-12-01T18:30:00Z");

    private JdbcClient jdbc;
    private JdbcUserAccounts accounts;
    private UserId user;

    @BeforeEach
    void createUser() {
        jdbc = TestDatabase.freshJdbcClient();
        accounts = new JdbcUserAccounts(jdbc);
        user = accounts.create(new EmailAddress("petar@mail.com"), "hash", Instant.now()).id();
    }

    private static Workout workout(UUID id, int reps) {
        LoggedExercise squat = new LoggedExercise("barbell-back-squat", Optional.empty(), false, OptionalInt.of(2),
                List.of(SetResult.of(62.5, reps), SetResult.of(62.5, reps - 1)));
        LoggedExercise pushUps = new LoggedExercise("push-up", Optional.of("barbell-bench-press"), false, OptionalInt.empty(),
                List.of(SetResult.bodyweight(15)));
        LoggedExercise skipped = new LoggedExercise("leg-press", Optional.empty(), true, OptionalInt.empty(), List.of());
        return new Workout(id, LocalDate.of(2026, 12, 1), Optional.of(SessionType.LOWER), FINISHED, false, true,
                List.of(squat, pushUps, skipped));
    }

    @Test
    @DisplayName("GYM-06c, GYM-07g: no saved schedule means the defaults; a saved one is read back")
    void schedules() {
        JdbcTrainingSchedules schedules = new JdbcTrainingSchedules(jdbc);
        assertThat(schedules.load(user)).isEqualTo(TrainingSchedule.DEFAULT);

        TrainingSchedule moved = new TrainingSchedule(List.of(DayOfWeek.TUESDAY, DayOfWeek.SATURDAY), false);
        schedules.save(user, moved);
        schedules.save(user, moved);

        assertThat(schedules.load(user)).isEqualTo(moved);
    }

    @Test
    @DisplayName("DAT-4, WRK-1: a workout is read back exactly and saving the same id replaces it")
    void workouts() {
        JdbcWorkouts workouts = new JdbcWorkouts(jdbc);
        UUID id = UUID.randomUUID();

        workouts.save(user, workout(id, 10));
        workouts.save(user, workout(id, 12));

        assertThat(workouts.all(user)).containsExactly(workout(id, 12));
        assertThat(workouts.find(user, id)).contains(workout(id, 12));
        assertThat(workouts.ownerOf(id)).contains(user);
        assertThat(workouts.ownerOf(UUID.randomUUID())).isEmpty();
    }

    @Test
    @DisplayName("WRK-6: a workout is found only for its owner")
    void ownership() {
        JdbcWorkouts workouts = new JdbcWorkouts(jdbc);
        UUID id = UUID.randomUUID();
        workouts.save(user, workout(id, 10));
        UserId other = accounts.create(new EmailAddress("friend@mail.com"), "hash", Instant.now()).id();

        assertThat(workouts.find(other, id)).isEmpty();
        assertThat(workouts.all(other)).isEmpty();
    }

    @Test
    @DisplayName("GYM-07c: own exercises are kept in the order they were added")
    void ownExercises() {
        JdbcOwnExercises own = new JdbcOwnExercises(jdbc);
        OwnExercise sled = new OwnExercise(UUID.randomUUID(), "Sled push", false);
        OwnExercise ropes = new OwnExercise(UUID.randomUUID(), "Battle ropes", true);

        own.save(user, sled);
        own.save(user, ropes);

        assertThat(own.all(user)).containsExactly(sled, ropes);
    }

    @Test
    @DisplayName("DAT-4, DAT-2: deleting an account deletes its schedule, workouts and own exercises")
    void deleteCascades() {
        new JdbcTrainingSchedules(jdbc).save(user, TrainingSchedule.DEFAULT);
        new JdbcWorkouts(jdbc).save(user, workout(UUID.randomUUID(), 10));
        new JdbcOwnExercises(jdbc).save(user, new OwnExercise(UUID.randomUUID(), "Sled push", false));
        assertThat(countRows()).isEqualTo(3);

        accounts.delete(user);

        assertThat(countRows()).isZero();
    }

    private long countRows() {
        return jdbc.sql("""
                SELECT (SELECT count(*) FROM training_schedule) + (SELECT count(*) FROM workout)
                     + (SELECT count(*) FROM own_exercise)
                """).query(Long.class).single();
    }
}
