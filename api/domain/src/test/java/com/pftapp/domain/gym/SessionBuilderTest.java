package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.onboarding.TrainingChoice;
import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.EnumSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class SessionBuilderTest {

    private static final Set<Equipment> FULL_GYM = EnumSet.allOf(Equipment.class);

    private final SessionBuilder builder = new SessionBuilder(ExerciseCatalogue.standard(), new PrescriptionTable());

    private static TrainingChoice training(Experience experience, int minutes, Set<Equipment> equipment) {
        return new TrainingChoice(3, minutes, experience, equipment);
    }

    @Test
    @DisplayName("GYM-01b: beginner FB-A, 60 minutes: 5 exercises from the template, each with its prescription")
    void gym01b() {
        PlannedSession session = builder.build(SessionType.FULL_BODY_A, training(Experience.BEGINNER, 60, FULL_GYM));

        assertThat(session.exercises()).extracting(planned -> planned.exercise().id())
                .containsExactly("barbell-back-squat", "romanian-deadlift", "barbell-bench-press", "barbell-row",
                        "overhead-press");
        assertThat(session.exercises()).extracting(PlannedExercise::prescription)
                .containsOnly(new Prescription(2, 8, 12, 2, 3, 120, 180));
        assertThat(session.exercises()).extracting(PlannedExercise::position).containsExactly(1, 2, 3, 4, 5);
    }

    @Test
    @DisplayName("GYM-01b: never more exercises than the template has slots")
    void gym01bTemplateLimit() {
        PlannedSession session = builder.build(SessionType.PUSH, training(Experience.INTERMEDIATE, 120, FULL_GYM));

        assertThat(session.exercises()).hasSize(5);
        assertThat(session.exercises().get(3).prescription()).isEqualTo(new Prescription(3, 10, 15, 1, 3, 60, 90));
    }

    @Test
    @DisplayName("GYM-01d: FB-B takes the second exercise of each slot and a vertical pull")
    void gym01dFullBodyB() {
        PlannedSession session = builder.build(SessionType.FULL_BODY_B, training(Experience.BEGINNER, 90, FULL_GYM));

        assertThat(session.exercises()).extracting(planned -> planned.exercise().id())
                .containsExactly("leg-press", "dumbbell-romanian-deadlift", "dumbbell-bench-press", "one-arm-dumbbell-row",
                        "pull-up", "cable-crunch");
    }

    @Test
    @DisplayName("GYM-01d: FB-C takes the third exercise of each slot and a vertical push")
    void gym01dFullBodyC() {
        PlannedSession session = builder.build(SessionType.FULL_BODY_C, training(Experience.INTERMEDIATE, 90, FULL_GYM));

        assertThat(session.exercises()).extracting(planned -> planned.exercise().id())
                .containsExactly("goblet-squat", "barbell-hip-thrust", "machine-chest-press", "seated-cable-row",
                        "machine-shoulder-press", "dead-bug");
    }

    @Test
    @DisplayName("GYM-01d: the choice wraps round when a slot has fewer options")
    void gym01dWraps() {
        PlannedSession session = builder.build(SessionType.FULL_BODY_C,
                training(Experience.INTERMEDIATE, 60, EnumSet.of(Equipment.BARBELL, Equipment.BENCH)));

        assertThat(session.exercises()).extracting(planned -> planned.exercise().id())
                .startsWith("barbell-back-squat", "glute-bridge");
    }

    @Test
    @DisplayName("GYM-01e: slots with no exercise for my equipment are left out")
    void gym01e() {
        PlannedSession session = builder.build(SessionType.UPPER, training(Experience.BEGINNER, 90, Set.of()));

        assertThat(session.exercises()).extracting(planned -> planned.exercise().id())
                .containsExactly("push-up", "pike-push-up");
        assertThat(session.exercises()).extracting(PlannedExercise::position).containsExactly(1, 2);
    }

    @Test
    @DisplayName("EXP-1: an advanced lifter does 4 sets on the first exercise and 3 on the rest")
    void advancedFirstSlot() {
        PlannedSession session = builder.build(SessionType.LEGS, training(Experience.ADVANCED, 60, FULL_GYM));

        assertThat(session.exercises()).extracting(planned -> planned.prescription().sets()).containsExactly(4, 3, 3, 3, 3);
    }

    @Test
    @DisplayName("GYM-01f: a cardio session has no exercises")
    void cardio() {
        assertThat(builder.build(SessionType.CARDIO, training(Experience.BEGINNER, 60, FULL_GYM)).exercises()).isEmpty();
    }
}
