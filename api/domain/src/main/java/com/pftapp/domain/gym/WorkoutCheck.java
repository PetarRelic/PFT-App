package com.pftapp.domain.gym;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;

/** GYM-03f, GYM-03c, WRK-5: the checks a workout must pass before it is saved. All problems are returned at once. */
public final class WorkoutCheck {

    private static final int MAX_EXERCISES = 20;
    private static final int MAX_SETS = 10;
    private static final double MAX_LOAD_KG = 500;
    private static final double LOAD_STEP_KG = 0.25;
    private static final int MAX_REPS = 100;
    private static final int MAX_RIR = 5;
    /** Phones' clocks may run a little ahead of the server's. */
    private static final Duration CLOCK_TOLERANCE = Duration.ofMinutes(5);

    private final ExerciseDirectory directory;
    private final ZoneId zone;

    public WorkoutCheck(ExerciseDirectory directory, ZoneId zone) {
        this.directory = directory;
        this.zone = zone;
    }

    public List<WorkoutProblem> problems(Workout workout, Instant now) {
        List<WorkoutProblem> problems = new ArrayList<>(timeProblems(workout, now));
        if (workout.exercises().isEmpty()) {
            problems.add(WorkoutProblem.of(WorkoutProblem.Code.NO_EXERCISES));
        } else if (workout.exercises().size() > MAX_EXERCISES) {
            problems.add(WorkoutProblem.of(WorkoutProblem.Code.TOO_MANY_EXERCISES));
        } else {
            for (int i = 0; i < workout.exercises().size(); i++) {
                int index = i;
                exerciseProblem(workout.exercises().get(i)).ifPresent(code -> problems.add(WorkoutProblem.at(code, index)));
            }
        }
        return problems;
    }

    private List<WorkoutProblem> timeProblems(Workout workout, Instant now) {
        List<WorkoutProblem> problems = new ArrayList<>();
        LocalDate today = LocalDate.ofInstant(now, zone);
        if (workout.date().isAfter(today)) {
            problems.add(WorkoutProblem.of(WorkoutProblem.Code.DATE_IN_FUTURE));
        } else if (!LoggingWindow.isOpen(workout.date(), today)) {
            problems.add(WorkoutProblem.of(WorkoutProblem.Code.DATE_TOO_OLD));
        } else if (workout.finishedAt().isAfter(now.plus(CLOCK_TOLERANCE))) {
            problems.add(WorkoutProblem.of(WorkoutProblem.Code.FINISHED_IN_FUTURE));
        } else if (LocalDate.ofInstant(workout.finishedAt(), zone).isBefore(workout.date())) {
            problems.add(WorkoutProblem.of(WorkoutProblem.Code.FINISHED_BEFORE_DATE));
        }
        return problems;
    }

    private Optional<WorkoutProblem.Code> exerciseProblem(LoggedExercise logged) {
        Optional<ExerciseInfo> info = directory.find(logged.exerciseId());
        if (info.isEmpty()) {
            return Optional.of(WorkoutProblem.Code.UNKNOWN_EXERCISE);
        }
        if (logged.lastSetRir().isPresent() && (logged.lastSetRir().getAsInt() < 0 || logged.lastSetRir().getAsInt() > MAX_RIR)) {
            return Optional.of(WorkoutProblem.Code.RIR_OUT_OF_RANGE);
        }
        if (logged.skipped()) {
            return Optional.empty();
        }
        return setsProblem(logged.sets(), info.get().bodyweight());
    }

    private static Optional<WorkoutProblem.Code> setsProblem(List<SetResult> sets, boolean bodyweight) {
        if (sets.isEmpty()) {
            return Optional.of(WorkoutProblem.Code.NO_SETS);
        }
        if (sets.size() > MAX_SETS) {
            return Optional.of(WorkoutProblem.Code.TOO_MANY_SETS);
        }
        return sets.stream().map(set -> setProblem(set, bodyweight)).flatMap(Optional::stream).findFirst();
    }

    private static Optional<WorkoutProblem.Code> setProblem(SetResult set, boolean bodyweight) {
        if (set.reps() < 0 || set.reps() > MAX_REPS) {
            return Optional.of(WorkoutProblem.Code.REPS_OUT_OF_RANGE);
        }
        OptionalDouble load = set.loadKg();
        if (bodyweight) {
            return load.isPresent() ? Optional.of(WorkoutProblem.Code.LOAD_NOT_ALLOWED) : Optional.empty();
        }
        if (load.isEmpty()) {
            return Optional.of(WorkoutProblem.Code.LOAD_MISSING);
        }
        return isValidLoad(load.getAsDouble()) ? Optional.empty() : Optional.of(WorkoutProblem.Code.LOAD_OUT_OF_RANGE);
    }

    private static boolean isValidLoad(double kg) {
        double steps = kg / LOAD_STEP_KG;
        return kg >= 0 && kg <= MAX_LOAD_KG && Math.abs(steps - Math.rint(steps)) < 1e-9;
    }
}
