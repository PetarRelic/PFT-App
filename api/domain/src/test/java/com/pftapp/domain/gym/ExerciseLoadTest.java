package com.pftapp.domain.gym;

import com.pftapp.domain.profile.Experience;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ExerciseLoadTest {

    private final ExerciseCatalogue catalogue = ExerciseCatalogue.standard();

    private Exercise exercise(String id) {
        return catalogue.find(id).orElseThrow();
    }

    @Test
    @DisplayName("PRG-2: upper-body compound +2.5 kg for everyone")
    void upperCompound() {
        assertThat(exercise("barbell-bench-press").incrementKg(Experience.BEGINNER)).isEqualTo(2.5);
        assertThat(exercise("barbell-bench-press").incrementKg(Experience.ADVANCED)).isEqualTo(2.5);
    }

    @Test
    @DisplayName("PRG-2: lower-body compound +5 kg for beginners, +2.5 kg otherwise")
    void lowerCompound() {
        assertThat(exercise("barbell-back-squat").incrementKg(Experience.BEGINNER)).isEqualTo(5.0);
        assertThat(exercise("barbell-back-squat").incrementKg(Experience.INTERMEDIATE)).isEqualTo(2.5);
    }

    @Test
    @DisplayName("PRG-2: isolation +1 kg")
    void isolation() {
        assertThat(exercise("dumbbell-lateral-raise").incrementKg(Experience.BEGINNER)).isEqualTo(1.0);
    }

    @Test
    @DisplayName("GYM-04b: lowering rounds down to 2.5 kg for barbell and machine, 1 kg for dumbbell, cable and isolation")
    void roundingDown() {
        assertThat(exercise("barbell-row").roundDownKg(54.0)).isEqualTo(52.5);
        assertThat(exercise("leg-press").roundDownKg(91.0)).isEqualTo(90.0);
        assertThat(exercise("dumbbell-bench-press").roundDownKg(19.8)).isEqualTo(19.0);
        assertThat(exercise("lat-pulldown").roundDownKg(49.5)).isEqualTo(49.0);
        assertThat(exercise("leg-extension").roundDownKg(40.5)).isEqualTo(40.0);
        assertThat(exercise("barbell-bench-press").roundDownKg(56.25)).isEqualTo(55.0);
    }
}
