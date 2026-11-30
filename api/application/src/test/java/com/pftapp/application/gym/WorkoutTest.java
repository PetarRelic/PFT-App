package com.pftapp.application.gym;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.domain.gym.LoggedExercise;
import com.pftapp.domain.gym.SessionType;
import com.pftapp.domain.gym.SetResult;
import com.pftapp.domain.gym.SuggestionReason;
import com.pftapp.domain.gym.Workout;
import com.pftapp.domain.gym.WorkoutProblem;
import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.OptionalInt;

import static com.pftapp.application.gym.GymFixtures.MONDAY;
import static com.pftapp.application.gym.GymFixtures.TUESDAY;
import static com.pftapp.application.gym.GymFixtures.morningOf;
import static com.pftapp.application.gym.GymFixtures.onboardedUser;
import static com.pftapp.application.gym.GymFixtures.own;
import static com.pftapp.application.gym.GymFixtures.planned;
import static com.pftapp.application.gym.GymFixtures.sets;
import static com.pftapp.application.gym.GymFixtures.training;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class WorkoutTest {

    private static final String SQUAT = "barbell-back-squat";
    private static final String BENCH = "barbell-bench-press";

    private final TestApplication app = new TestApplication();
    private UserId user;

    @BeforeEach
    void beginnerOnFourDays() {
        user = onboardedUser(app, "petar@mail.com", training(4, Experience.BEGINNER));
    }

    private ExerciseView nextLowerSquat() {
        return app.showPlan.week(user, TUESDAY).days().get(4).session().orElseThrow().exercises().getFirst();
    }

    @Test
    @DisplayName("GYM-03a, GYM-04a: a logged session sets the next session's weight (PRG-b)")
    void gym03a() {
        Workout tuesday = planned(TUESDAY, SessionType.LOWER, sets(SQUAT, 60, 12, 12));

        Workout saved = app.logWorkout.save(user, tuesday);

        assertThat(saved.late()).isFalse();
        assertThat(app.showPlan.today(user).day().status()).isEqualTo(DayStatus.DONE);
        ExerciseView squat = nextLowerSquat();
        assertThat(squat.suggestion().loadKg()).isEqualTo(OptionalDouble.of(65));
        assertThat(squat.suggestion().reason()).isEqualTo(SuggestionReason.ADD_WEIGHT);
        assertThat(squat.lastResult().orElseThrow().date()).isEqualTo(TUESDAY);
    }

    @Test
    @DisplayName("WRK-1: saving the same workout id twice keeps one workout")
    void wrk1() {
        Workout tuesday = planned(TUESDAY, SessionType.LOWER, sets(SQUAT, 60, 10, 10));

        app.logWorkout.save(user, tuesday);
        app.logWorkout.save(user, tuesday);

        assertThat(app.workouts.count()).isEqualTo(1);
        assertThat(app.getWorkouts.one(user, tuesday.id())).isEqualTo(tuesday);
    }

    @Test
    @DisplayName("GYM-03g, decision 7: a workout logged 2 days later is LATE_LOG and still changes the next weight")
    void gym03g() {
        app.clock.advance(Duration.ofDays(1));
        Workout monday = new Workout(java.util.UUID.randomUUID(), MONDAY, Optional.of(SessionType.UPPER),
                morningOf(TUESDAY.plusDays(1)), false, false, List.of(sets(BENCH, 40, 12, 12)));

        Workout saved = app.logWorkout.save(user, monday);

        assertThat(saved.late()).isTrue();
        ExerciseView bench = app.showPlan.week(user, TUESDAY).days().get(3).session().orElseThrow().exercises().getFirst();
        assertThat(bench.suggestion().reason()).isNotEqualTo(SuggestionReason.FIRST_TIME);
        assertThat(bench.lastResult()).isPresent();
    }

    @Test
    @DisplayName("GYM-03h: a workout cannot be changed more than 7 days after its date, but resending it is fine")
    void gym03h() {
        Workout tuesday = planned(TUESDAY, SessionType.LOWER, sets(SQUAT, 60, 10, 10));
        app.logWorkout.save(user, tuesday);
        app.clock.advance(Duration.ofDays(8));

        assertThat(app.logWorkout.save(user, tuesday)).isEqualTo(tuesday);
        Workout changed = new Workout(tuesday.id(), TUESDAY, tuesday.sessionType(), tuesday.finishedAt(), false, false,
                List.of(sets(SQUAT, 70, 10, 10)));
        assertThatThrownBy(() -> app.logWorkout.save(user, changed)).isInstanceOf(WorkoutLockedException.class);
    }

    @Test
    @DisplayName("GYM-03h: a workout can be corrected up to 7 days after its date")
    void gym03hCorrection() {
        Workout tuesday = planned(TUESDAY, SessionType.LOWER, sets(SQUAT, 60, 10, 10));
        app.logWorkout.save(user, tuesday);
        app.clock.advance(Duration.ofDays(6));

        Workout corrected = new Workout(tuesday.id(), TUESDAY, tuesday.sessionType(), tuesday.finishedAt(), false, false,
                List.of(sets(SQUAT, 60, 11, 10)));
        app.logWorkout.save(user, corrected);

        assertThat(app.getWorkouts.one(user, tuesday.id()).exercises().getFirst().sets().getFirst().reps()).isEqualTo(11);
    }

    @Test
    @DisplayName("WRK-5: a refused workout reports every problem")
    void wrk5() {
        Workout broken = planned(TUESDAY, SessionType.LOWER, sets("moon-squat", 60, 10), sets(SQUAT, 60.1, 10));

        assertThatThrownBy(() -> app.logWorkout.save(user, broken))
                .isInstanceOfSatisfying(WorkoutInvalidException.class, e -> assertThat(e.problems())
                        .extracting(WorkoutProblem::code)
                        .containsExactly(WorkoutProblem.Code.UNKNOWN_EXERCISE, WorkoutProblem.Code.LOAD_OUT_OF_RANGE));
        assertThat(app.workouts.count()).isZero();
    }

    @Test
    @DisplayName("WRK-6: another user's workout is not found, and its id cannot be taken over")
    void wrk6() {
        Workout tuesday = planned(TUESDAY, SessionType.LOWER, sets(SQUAT, 60, 10, 10));
        app.logWorkout.save(user, tuesday);
        UserId other = onboardedUser(app, "friend@mail.com", training(3, Experience.BEGINNER));

        assertThatThrownBy(() -> app.getWorkouts.one(other, tuesday.id())).isInstanceOf(WorkoutNotFoundException.class);
        assertThatThrownBy(() -> app.logWorkout.save(other, tuesday)).isInstanceOf(WorkoutNotFoundException.class);
        assertThat(app.getWorkouts.between(other, MONDAY, MONDAY.plusDays(6))).isEmpty();
    }

    @Test
    @DisplayName("GYM-03b: a skipped exercise is saved as skipped and does not count")
    void gym03b() {
        LoggedExercise skippedSquat = new LoggedExercise(SQUAT, Optional.empty(), true, OptionalInt.empty(), List.of());
        app.logWorkout.save(user, planned(TUESDAY, SessionType.LOWER, skippedSquat));

        assertThat(nextLowerSquat().suggestion().reason()).isEqualTo(SuggestionReason.FIRST_TIME);
    }

    @Test
    @DisplayName("GYM-01a: a planned session not logged by the end of the next day is missed")
    void missed() {
        app.clock.advance(Duration.ofDays(1));

        WeekView week = app.showPlan.week(user, TUESDAY);

        assertThat(week.days().get(0).status()).isEqualTo(DayStatus.MISSED);
        assertThat(week.days().get(1).status()).isEqualTo(DayStatus.PLANNED);
    }

    @Test
    @DisplayName("GYM-05a, GYM-05c: swap options are the other exercises of the slot, with their own suggestion")
    void gym05() {
        app.logWorkout.save(user, own(TUESDAY, sets("leg-press", 100, 12, 12)));

        List<ExerciseView> options = app.showPlan.swapOptions(user, TUESDAY, 1);

        assertThat(options).extracting(ExerciseView::exerciseId)
                .containsExactly("leg-press", "goblet-squat", "bodyweight-squat");
        assertThat(options.getFirst().suggestion().loadKg()).isEqualTo(OptionalDouble.of(105));
        assertThat(options.get(1).suggestion().reason()).isEqualTo(SuggestionReason.FIRST_TIME);
        assertThat(options).allSatisfy(option -> assertThat(option.position()).isEqualTo(1));
    }

    @Test
    @DisplayName("GYM-05a: a position the session does not have gives no options")
    void gym05NoSuchPosition() {
        assertThatThrownBy(() -> app.showPlan.swapOptions(user, TUESDAY, 99)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.showPlan.swapOptions(user, TUESDAY.plusDays(1), 1)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    @DisplayName("GYM-07f, GYM-07h: a catalogue exercise from an own workout counts, but the planned day stays open")
    void gym07fh() {
        app.logWorkout.save(user, own(TUESDAY, sets(SQUAT, 60, 12, 12)));

        assertThat(app.showPlan.today(user).day().status()).isEqualTo(DayStatus.PLANNED);
        assertThat(app.showPlan.today(user).day().workouts()).hasSize(1);
        assertThat(nextLowerSquat().suggestion().loadKg()).isEqualTo(OptionalDouble.of(65));
    }

    @Test
    @DisplayName("GYM-07c, GYM-07e: own exercises are saved, offered again and logged with their last result")
    void gym07c() {
        ExerciseItem sled = app.exercises.createOwn(user, "  Sled push ", false);
        ExerciseItem again = app.exercises.createOwn(user, "sled push", false);

        assertThat(again).isEqualTo(sled);
        assertThat(sled.own()).isTrue();
        assertThat(app.exercises.list(user)).last().isEqualTo(sled);
        assertThat(app.exercises.list(user)).first().extracting(ExerciseItem::id).isEqualTo(SQUAT);

        app.logWorkout.save(user, own(TUESDAY, sets(sled.id(), 80, 20)));
        assertThat(app.exercises.lastResult(user, sled.id()).orElseThrow().sets())
                .containsExactly(SetResult.of(80, 20));
        assertThat(app.exercises.lastResult(user, "nothing")).isEmpty();
    }

    @Test
    @DisplayName("GYM-07c: an own exercise needs a name of 1 to 60 characters, and is not visible to others")
    void gym07cRules() {
        assertThatThrownBy(() -> app.exercises.createOwn(user, "   ", false)).isInstanceOf(InvalidInputException.class);
        assertThatThrownBy(() -> app.exercises.createOwn(user, "x".repeat(61), false)).isInstanceOf(InvalidInputException.class);

        ExerciseItem sled = app.exercises.createOwn(user, "Sled push", false);
        UserId other = onboardedUser(app, "friend@mail.com", training(3, Experience.BEGINNER));
        assertThatThrownBy(() -> app.logWorkout.save(other, own(TUESDAY, sets(sled.id(), 80, 20))))
                .isInstanceOf(WorkoutInvalidException.class);
    }

    @Test
    @DisplayName("GYM-07d: earlier workouts can be listed to copy one")
    void gym07d() {
        Workout first = own(MONDAY, sets(SQUAT, 60, 10));
        Workout second = own(TUESDAY, sets(BENCH, 40, 10));
        app.logWorkout.save(user, second);
        app.logWorkout.save(user, first);

        assertThat(app.getWorkouts.between(user, MONDAY, TUESDAY)).containsExactly(first, second);
        assertThat(app.getWorkouts.recent(user, 1)).containsExactly(second);
    }

    @Test
    @DisplayName("GYM-04g: a planned workout in a deload week is marked as deload")
    void deloadMarked() {
        UserId intermediate = onboardedUser(app, "friend@mail.com", training(4, Experience.INTERMEDIATE));
        app.clock.advance(Duration.ofDays(34));

        Workout saved = app.logWorkout.save(intermediate,
                planned(MONDAY.plusWeeks(5), SessionType.UPPER, sets(BENCH, 50, 6, 6)));

        assertThat(saved.deload()).isTrue();
        assertThat(app.logWorkout.save(intermediate, own(MONDAY.plusWeeks(5), sets(BENCH, 50, 6))).deload()).isFalse();
    }

    @Test
    @DisplayName("GYM-07a: own workouts can be logged without a finished questionnaire's plan")
    void ownWorkoutWithPlanOff() {
        app.followPlan.set(user, false);

        assertThat(app.logWorkout.save(user, own(TUESDAY, sets(SQUAT, 60, 10))).isOwn()).isTrue();
    }
}
