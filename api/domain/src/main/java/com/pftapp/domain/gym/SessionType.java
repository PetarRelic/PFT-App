package com.pftapp.domain.gym;

import java.util.Collections;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** Session types of the split (SPL-1) with their template slots (SPL-4). */
public enum SessionType {
    FULL_BODY_A(0, Area.all(), Slot.SQUAT, Slot.HINGE, Slot.HORIZONTAL_PUSH, Slot.HORIZONTAL_PULL, Slot.VERTICAL_PUSH,
            Slot.CORE),
    FULL_BODY_B(1, Area.all(), Slot.SQUAT, Slot.HINGE, Slot.HORIZONTAL_PUSH, Slot.HORIZONTAL_PULL, Slot.VERTICAL_PULL,
            Slot.CORE),
    FULL_BODY_C(2, Area.all(), Slot.SQUAT, Slot.HINGE, Slot.HORIZONTAL_PUSH, Slot.HORIZONTAL_PULL, Slot.VERTICAL_PUSH,
            Slot.CORE),
    UPPER(0, EnumSet.of(Area.UPPER_PUSH, Area.UPPER_PULL), Slot.HORIZONTAL_PUSH, Slot.HORIZONTAL_PULL, Slot.VERTICAL_PUSH,
            Slot.VERTICAL_PULL, Slot.BICEPS, Slot.TRICEPS),
    LOWER(0, EnumSet.of(Area.LEGS), Slot.SQUAT, Slot.HINGE, Slot.SINGLE_LEG, Slot.HAMSTRING_CURL, Slot.CALVES, Slot.CORE),
    PUSH(0, EnumSet.of(Area.UPPER_PUSH), Slot.HORIZONTAL_PUSH, Slot.VERTICAL_PUSH, Slot.INCLINE_PUSH, Slot.LATERAL_RAISE,
            Slot.TRICEPS),
    PULL(0, EnumSet.of(Area.UPPER_PULL), Slot.VERTICAL_PULL, Slot.HORIZONTAL_PULL, Slot.REAR_DELT, Slot.BICEPS,
            Slot.BACK_EXTENSION),
    LEGS(0, EnumSet.of(Area.LEGS), Slot.SQUAT, Slot.HINGE, Slot.SINGLE_LEG, Slot.QUAD_ISOLATION, Slot.HAMSTRING_CURL,
            Slot.CALVES),
    CARDIO(0, EnumSet.noneOf(Area.class));

    /** GYM-06b: sessions clash when they train the same area. */
    private enum Area {
        UPPER_PUSH,
        UPPER_PULL,
        LEGS;

        static Set<Area> all() {
            return EnumSet.allOf(Area.class);
        }
    }

    private final int choiceIndex;
    private final Set<Area> areas;
    private final List<Slot> slots;

    SessionType(int choiceIndex, Set<Area> areas, Slot... slots) {
        this.choiceIndex = choiceIndex;
        this.areas = areas;
        this.slots = List.of(slots);
    }

    public List<Slot> slots() {
        return slots;
    }

    public boolean isLifting() {
        return this != CARDIO;
    }

    /** GYM-01d: FB-A takes the first exercise of a slot, FB-B the second, FB-C the third. */
    int choiceIndex() {
        return choiceIndex;
    }

    /** GYM-06b. */
    public boolean clashesWith(SessionType other) {
        return !Collections.disjoint(areas, other.areas);
    }
}
