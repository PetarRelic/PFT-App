package com.pftapp.domain.gym;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.UUID;

import static com.pftapp.domain.gym.WorkoutFixtures.BELGRADE;
import static com.pftapp.domain.gym.WorkoutFixtures.eveningOf;
import static com.pftapp.domain.gym.WorkoutFixtures.logged;
import static com.pftapp.domain.gym.WorkoutFixtures.skipped;
import static com.pftapp.domain.gym.WorkoutFixtures.workout;
import static org.assertj.core.api.Assertions.assertThat;

class WorkoutCheckTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 30);
    private static final Instant NOW = eveningOf(TODAY).plusSeconds(3600);
    private static final ExerciseDirectory DIRECTORY = id -> switch (id) {
        case "barbell-back-squat" -> Optional.of(new ExerciseInfo(id, false));
        case "push-up" -> Optional.of(new ExerciseInfo(id, true));
        default -> Optional.empty();
    };

    private final WorkoutCheck check = new WorkoutCheck(DIRECTORY, BELGRADE);

    private List<WorkoutProblem> problems(Workout workout) {
        return check.problems(workout, NOW);
    }

    private static WorkoutProblem problem(WorkoutProblem.Code code, int exercise) {
        return new WorkoutProblem(code, OptionalInt.of(exercise));
    }

    private static LoggedExercise bodyweight(int... reps) {
        List<SetResult> sets = java.util.Arrays.stream(reps).mapToObj(SetResult::bodyweight).toList();
        return new LoggedExercise("push-up", Optional.empty(), false, OptionalInt.empty(), sets);
    }

    @Test
    @DisplayName("GYM-03a: a normal workout has no problems")
    void valid() {
        assertThat(problems(workout(TODAY, logged("barbell-back-squat", 60, 12, 12), bodyweight(10, 10), skipped("push-up"))))
                .isEmpty();
    }

    @Test
    @DisplayName("WRK-5: a session date in the future is refused")
    void futureDate() {
        Workout tomorrow = new Workout(UUID.randomUUID(), TODAY.plusDays(1), Optional.empty(), NOW, false, false,
                List.of(logged("barbell-back-squat", 60, 10)));

        assertThat(problems(tomorrow)).containsExactly(new WorkoutProblem(WorkoutProblem.Code.DATE_IN_FUTURE, OptionalInt.empty()));
    }

    @Test
    @DisplayName("GYM-03g: a session date up to 7 days back is fine, older is refused")
    void dateTooOld() {
        Workout weekAgo = new Workout(UUID.randomUUID(), TODAY.minusDays(7), Optional.empty(), NOW, false, false,
                List.of(logged("barbell-back-squat", 60, 10)));
        Workout older = new Workout(UUID.randomUUID(), TODAY.minusDays(8), Optional.empty(), NOW, false, false,
                List.of(logged("barbell-back-squat", 60, 10)));

        assertThat(problems(weekAgo)).isEmpty();
        assertThat(problems(older)).containsExactly(new WorkoutProblem(WorkoutProblem.Code.DATE_TOO_OLD, OptionalInt.empty()));
    }

    @Test
    @DisplayName("WRK-5: a finish time in the future or before the session day is refused")
    void finishTime() {
        Workout future = new Workout(UUID.randomUUID(), TODAY, Optional.empty(), NOW.plusSeconds(3600), false, false,
                List.of(logged("barbell-back-squat", 60, 10)));
        Workout early = new Workout(UUID.randomUUID(), TODAY, Optional.empty(), eveningOf(TODAY.minusDays(1)), false, false,
                List.of(logged("barbell-back-squat", 60, 10)));

        assertThat(problems(future)).extracting(WorkoutProblem::code).containsExactly(WorkoutProblem.Code.FINISHED_IN_FUTURE);
        assertThat(problems(early)).extracting(WorkoutProblem::code).containsExactly(WorkoutProblem.Code.FINISHED_BEFORE_DATE);
    }

    @Test
    @DisplayName("WRK-5: a workout needs 1 to 20 exercises")
    void exerciseCount() {
        assertThat(problems(workout(TODAY))).extracting(WorkoutProblem::code).containsExactly(WorkoutProblem.Code.NO_EXERCISES);
        LoggedExercise[] many = java.util.stream.IntStream.range(0, 21)
                .mapToObj(i -> logged("barbell-back-squat", 60, 10)).toArray(LoggedExercise[]::new);
        assertThat(problems(workout(TODAY, many))).extracting(WorkoutProblem::code)
                .containsExactly(WorkoutProblem.Code.TOO_MANY_EXERCISES);
    }

    @Test
    @DisplayName("GYM-07b: an unknown exercise is refused")
    void unknownExercise() {
        assertThat(problems(workout(TODAY, logged("moon-squat", 60, 10))))
                .containsExactly(problem(WorkoutProblem.Code.UNKNOWN_EXERCISE, 0));
    }

    @Test
    @DisplayName("GYM-03f: weight 0 to 500 kg in steps of 0.25 kg")
    void loadRange() {
        assertThat(problems(workout(TODAY, logged("barbell-back-squat", 0, 10), logged("barbell-back-squat", 500, 1)))).isEmpty();
        assertThat(problems(workout(TODAY, logged("barbell-back-squat", 500.25, 10), logged("barbell-back-squat", 60.1, 10))))
                .containsExactly(problem(WorkoutProblem.Code.LOAD_OUT_OF_RANGE, 0), problem(WorkoutProblem.Code.LOAD_OUT_OF_RANGE, 1));
    }

    @Test
    @DisplayName("GYM-03f: reps 0 to 100 per set, 1 to 10 sets")
    void repsAndSets() {
        assertThat(problems(workout(TODAY, logged("barbell-back-squat", 60, 101))))
                .containsExactly(problem(WorkoutProblem.Code.REPS_OUT_OF_RANGE, 0));
        assertThat(problems(workout(TODAY, logged("barbell-back-squat", 60))))
                .containsExactly(problem(WorkoutProblem.Code.NO_SETS, 0));
        assertThat(problems(workout(TODAY, logged("barbell-back-squat", 60, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1))))
                .containsExactly(problem(WorkoutProblem.Code.TOO_MANY_SETS, 0));
    }

    @Test
    @DisplayName("GYM-03f: body-weight exercises have no weight, weighted ones need one")
    void loadPresence() {
        assertThat(problems(workout(TODAY, logged("push-up", 10, 10))))
                .containsExactly(problem(WorkoutProblem.Code.LOAD_NOT_ALLOWED, 0));
        LoggedExercise squatWithoutWeight = new LoggedExercise("barbell-back-squat", Optional.empty(), false, OptionalInt.empty(),
                List.of(SetResult.bodyweight(10)));
        assertThat(problems(workout(TODAY, squatWithoutWeight)))
                .containsExactly(problem(WorkoutProblem.Code.LOAD_MISSING, 0));
    }

    @Test
    @DisplayName("GYM-03c: RIR is 0 to 5")
    void rir() {
        LoggedExercise rirSix = new LoggedExercise("barbell-back-squat", Optional.empty(), false, OptionalInt.of(6),
                List.of(SetResult.of(60, 10)));

        assertThat(problems(workout(TODAY, rirSix))).containsExactly(problem(WorkoutProblem.Code.RIR_OUT_OF_RANGE, 0));
    }
}
