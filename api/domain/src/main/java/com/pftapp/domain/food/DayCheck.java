package com.pftapp.domain.food;

import com.pftapp.domain.Rounding;

import java.util.Optional;
import java.util.OptionalInt;

/**
 * MEAL-5: the deficit window is max(floor, target − 300) to target; protein under 90% adds LOW_PROTEIN.
 * POL-1: below the floor counts only once the day is complete.
 */
public final class DayCheck {

    /** POL-1: a day is complete when every meal slot has an entry or the day has passed. */
    public enum Completeness { OPEN, COMPLETE }

    private static final double WINDOW_WIDTH_KCAL = 300;
    private static final double PROTEIN_SHARE = 0.9;

    private DayCheck() {
    }

    public static DayIntake of(DayTarget target, Nutrients total) {
        return of(target, total, Completeness.COMPLETE);
    }

    public static DayIntake of(DayTarget target, Nutrients total, Completeness completeness) {
        double left = target.kcal() - total.kcal();
        boolean lowProtein = total.kcal() > 0 && total.proteinG() < PROTEIN_SHARE * target.proteinG();
        return new DayIntake(
                Rounding.halfAwayFromZero(total.kcal()),
                Rounding.halfAwayFromZero(total.proteinG()),
                Rounding.halfAwayFromZero(total.fatG()),
                Rounding.halfAwayFromZero(total.carbsG()),
                status(target, total, completeness),
                Math.max(0, Rounding.halfAwayFromZero(left)),
                Math.max(0, Rounding.halfAwayFromZero(-left)),
                lowProtein ? OptionalInt.of(Rounding.halfAwayFromZero(target.proteinG() - total.proteinG()))
                        : OptionalInt.empty());
    }

    private static Optional<IntakeStatus> status(DayTarget target, Nutrients total, Completeness completeness) {
        double kcal = total.kcal();
        if (kcal <= 0) {
            return Optional.empty();
        }
        if (kcal < target.floorKcal()) {
            return Optional.of(completeness == Completeness.COMPLETE ? IntakeStatus.UNDER_FLOOR : IntakeStatus.ROOM_LEFT);
        }
        if (kcal > target.kcal()) {
            return Optional.of(IntakeStatus.OVER_TARGET);
        }
        double windowStart = Math.max(target.floorKcal(), target.kcal() - WINDOW_WIDTH_KCAL);
        return Optional.of(kcal >= windowStart ? IntakeStatus.IN_WINDOW : IntakeStatus.ROOM_LEFT);
    }
}
