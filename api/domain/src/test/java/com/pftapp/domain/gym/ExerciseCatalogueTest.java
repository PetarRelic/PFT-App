package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.Equipment;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class ExerciseCatalogueTest {

    private static final Set<Equipment> SMALL_GYM = EnumSet.of(Equipment.DUMBBELLS, Equipment.BENCH);

    private final ExerciseCatalogue catalogue = ExerciseCatalogue.standard();

    @Test
    @DisplayName("CAT-1: about 45 exercises, each with names in both languages")
    void cat1() {
        assertThat(catalogue.all()).hasSizeGreaterThanOrEqualTo(45);
        assertThat(catalogue.all()).allSatisfy(exercise -> {
            assertThat(exercise.nameEn()).isNotBlank();
            assertThat(exercise.nameSr()).isNotBlank();
        });
    }

    @Test
    @DisplayName("CAT-3: no id repeats")
    void cat3UniqueIds() {
        List<String> ids = catalogue.all().stream().map(Exercise::id).toList();

        assertThat(ids).doesNotHaveDuplicates();
    }

    @ParameterizedTest
    @EnumSource(Slot.class)
    @DisplayName("CAT-3: every slot has an exercise that needs only dumbbells, a bench or nothing")
    void cat3SmallGym(Slot slot) {
        assertThat(catalogue.availableFor(slot, SMALL_GYM)).isNotEmpty();
    }

    @Test
    @DisplayName("CAT-3: a row with an unknown slot is refused")
    void cat3UnknownValue() {
        String csv = "id;slot;name_en;name_sr;primary;secondary;kind;load;equipment\n"
                + "x;JUMPING;Jump;Skok;QUADS;;COMPOUND;BODYWEIGHT;\n";

        assertThatIllegalArgumentException().isThrownBy(() -> ExerciseCatalogue.parse(csv));
    }

    @Test
    @DisplayName("CAT-3: a row with a missing name is refused")
    void cat3MissingName() {
        String csv = "id;slot;name_en;name_sr;primary;secondary;kind;load;equipment\n"
                + "x;SQUAT;Squat;;QUADS;;COMPOUND;BODYWEIGHT;\n";

        assertThatIllegalArgumentException().isThrownBy(() -> ExerciseCatalogue.parse(csv));
    }

    @Test
    @DisplayName("CAT-3: a repeated id is refused")
    void cat3RepeatedId() {
        String row = "x;SQUAT;Squat;Čučanj;QUADS;;COMPOUND;BODYWEIGHT;\n";
        String csv = "id;slot;name_en;name_sr;primary;secondary;kind;load;equipment\n" + row + row;

        assertThatIllegalArgumentException().isThrownBy(() -> ExerciseCatalogue.parse(csv));
    }

    @Test
    @DisplayName("CAT-4: exercises of a slot keep the file order, filtered by equipment")
    void cat4Order() {
        assertThat(catalogue.availableFor(Slot.SQUAT, EnumSet.allOf(Equipment.class)))
                .extracting(Exercise::id)
                .containsExactly("barbell-back-squat", "leg-press", "goblet-squat", "bodyweight-squat");
        assertThat(catalogue.availableFor(Slot.SQUAT, SMALL_GYM))
                .extracting(Exercise::id)
                .containsExactly("goblet-squat", "bodyweight-squat");
    }

    @Test
    @DisplayName("CAT-1: an exercise is found by id")
    void findById() {
        Exercise squat = catalogue.find("barbell-back-squat").orElseThrow();

        assertThat(squat.slot()).isEqualTo(Slot.SQUAT);
        assertThat(squat.primary()).isEqualTo(MuscleGroup.QUADS);
        assertThat(squat.secondary()).containsExactlyInAnyOrder(MuscleGroup.HAMSTRINGS_GLUTES, MuscleGroup.CORE);
        assertThat(squat.kind()).isEqualTo(MovementKind.COMPOUND);
        assertThat(squat.load()).isEqualTo(LoadType.BARBELL);
        assertThat(squat.equipment()).containsExactly(Equipment.BARBELL);
        assertThat(catalogue.find("unknown")).isEmpty();
    }

    @Test
    @DisplayName("GYM-03f: body-weight exercises are marked as such")
    void bodyweight() {
        assertThat(catalogue.find("push-up").orElseThrow().isBodyweight()).isTrue();
        assertThat(catalogue.find("pull-up").orElseThrow().isBodyweight()).isTrue();
        assertThat(catalogue.find("barbell-bench-press").orElseThrow().isBodyweight()).isFalse();
    }
}
