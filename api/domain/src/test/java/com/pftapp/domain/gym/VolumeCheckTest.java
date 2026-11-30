package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.util.EnumSet;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class VolumeCheckTest {

    private final WeekPlanner planner = new WeekPlanner(ExerciseCatalogue.standard());

    private static List<Integer> sets(WeekPlan plan, DayOfWeek day) {
        return plan.sessionOn(day).orElseThrow().exercises().stream().map(planned -> planned.prescription().sets()).toList();
    }

    @Test
    @DisplayName("GYM-01h: beginner, 3 x 60 min, full gym: chest and quads get sets on Monday, back loses one on Friday")
    void balancesTheWeek() {
        TrainingChoice training = new TrainingChoice(3, 60, Experience.BEGINNER, EnumSet.allOf(Equipment.class));

        WeekPlan plan = planner.plan(training, WeeklySplit.defaultDays(3), 1);

        assertThat(sets(plan, DayOfWeek.MONDAY)).containsExactly(4, 2, 4, 2, 2);
        assertThat(sets(plan, DayOfWeek.WEDNESDAY)).containsExactly(2, 2, 2, 2, 2);
        assertThat(sets(plan, DayOfWeek.FRIDAY)).containsExactly(2, 2, 2, 1, 2);
        assertThat(plan.volumeFlags()).isEmpty();
    }

    @Test
    @DisplayName("GYM-01h: sets go to the next exercise when the first has 5; groups still out of range are flagged")
    void flagsWhatCannotBeFixed() {
        TrainingChoice training = new TrainingChoice(2, 30, Experience.BEGINNER, EnumSet.of(Equipment.DUMBBELLS, Equipment.BENCH));

        WeekPlan plan = planner.plan(training, WeeklySplit.defaultDays(2), 1);

        assertThat(plan.volumeFlags()).containsExactlyInAnyOrder(MuscleGroup.BACK, MuscleGroup.SHOULDERS);
        assertThat(sets(plan, DayOfWeek.MONDAY)).containsExactly(5, 2, 5);
        assertThat(sets(plan, DayOfWeek.THURSDAY)).containsExactly(3, 2, 3);
    }

    @Test
    @DisplayName("GYM-01h: a compound counts fully for its primary group and half for each secondary group")
    void counting() {
        TrainingChoice training = new TrainingChoice(2, 30, Experience.BEGINNER, EnumSet.of(Equipment.DUMBBELLS, Equipment.BENCH));
        SessionBuilder builder = new SessionBuilder(ExerciseCatalogue.standard(), new PrescriptionTable());
        PlannedSession session = builder.build(SessionType.FULL_BODY_A, training);

        WeeklyVolume volume = WeeklyVolume.of(List.of(session));

        assertThat(volume.sets(MuscleGroup.CHEST)).isEqualTo(2.0);
        assertThat(volume.sets(MuscleGroup.QUADS)).isEqualTo(2.0);
        assertThat(volume.sets(MuscleGroup.HAMSTRINGS_GLUTES)).isEqualTo(3.0);
        assertThat(volume.sets(MuscleGroup.BACK)).isEqualTo(1.0);
        assertThat(volume.sets(MuscleGroup.SHOULDERS)).isEqualTo(1.0);
    }

    @Test
    @DisplayName("GYM-01c: the same answers and week give the same plan")
    void gym01c() {
        TrainingChoice training = new TrainingChoice(4, 75, Experience.INTERMEDIATE, EnumSet.allOf(Equipment.class));

        assertThat(planner.plan(training, WeeklySplit.defaultDays(4), 3))
                .isEqualTo(planner.plan(training, WeeklySplit.defaultDays(4), 3));
    }

    @Test
    @DisplayName("GYM-01d: a session type that repeats in the week has the same exercises")
    void gym01dRepeats() {
        TrainingChoice training = new TrainingChoice(4, 60, Experience.INTERMEDIATE, EnumSet.allOf(Equipment.class));

        WeekPlan plan = planner.plan(training, WeeklySplit.defaultDays(4), 1);

        assertThat(exerciseIds(plan, DayOfWeek.MONDAY)).isEqualTo(exerciseIds(plan, DayOfWeek.THURSDAY));
        assertThat(exerciseIds(plan, DayOfWeek.TUESDAY)).isEqualTo(exerciseIds(plan, DayOfWeek.FRIDAY));
        assertThat(plan.sessionOn(DayOfWeek.WEDNESDAY)).isEmpty();
    }

    private static List<String> exerciseIds(WeekPlan plan, DayOfWeek day) {
        return plan.sessionOn(day).orElseThrow().exercises().stream().map(planned -> planned.exercise().id()).toList();
    }
}
