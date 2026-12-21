package com.pftapp.domain.gym;

import com.pftapp.domain.onboarding.Equipment;
import com.pftapp.domain.profile.Experience;

import java.util.List;
import java.util.Objects;
import java.util.Set;

/** One row of the exercise catalogue (CAT-1). */
public record Exercise(
        String id,
        Slot slot,
        String nameEn,
        String nameSr,
        MuscleGroup primary,
        Set<MuscleGroup> secondary,
        MovementKind kind,
        LoadType load,
        Set<Equipment> equipment) {

    private static final double UPPER_COMPOUND_STEP_KG = 2.5;
    private static final double BEGINNER_LOWER_COMPOUND_STEP_KG = 5.0;
    private static final double ISOLATION_STEP_KG = 1.0;

    public Exercise {
        Objects.requireNonNull(id, "id");
        secondary = Set.copyOf(secondary);
        equipment = Set.copyOf(equipment);
    }

    public boolean isBodyweight() {
        return load == LoadType.BODYWEIGHT;
    }

    /** HOW-2a: the secondary muscles in a fixed order (the order of {@link MuscleGroup}), so answers never change. */
    public List<MuscleGroup> secondaryInOrder() {
        return secondary.stream().sorted().toList();
    }

    public boolean isAvailableWith(Set<Equipment> available) {
        return available.containsAll(equipment);
    }

    /** PRG-2. */
    public double incrementKg(Experience experience) {
        if (kind == MovementKind.ISOLATION) {
            return ISOLATION_STEP_KG;
        }
        boolean beginnerLegs = slot.isLowerBody() && experience == Experience.BEGINNER;
        return beginnerLegs ? BEGINNER_LOWER_COMPOUND_STEP_KG : UPPER_COMPOUND_STEP_KG;
    }

    /** GYM-04b: lowered weights round down to the smallest step of this kind of exercise. */
    public double roundDownKg(double kg) {
        double step = kind == MovementKind.ISOLATION ? ISOLATION_STEP_KG : load.stepKg();
        return Math.floor(kg / step + 1e-9) * step;
    }
}
