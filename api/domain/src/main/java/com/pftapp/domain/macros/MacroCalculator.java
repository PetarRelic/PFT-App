package com.pftapp.domain.macros;

import com.pftapp.domain.Rounding;

import java.util.EnumSet;
import java.util.Set;

/** Daily macros from the calorie target: rules MAC-1 to MAC-10. */
public class MacroCalculator {

    private static final double KCAL_PER_G_PROTEIN = 4;
    private static final double KCAL_PER_G_CARBS = 4;
    private static final double KCAL_PER_G_FAT = 9;

    private static final double REFERENCE_BMI = 25;
    private static final double PROTEIN_G_PER_KG = 2.0;
    private static final double REDUCED_PROTEIN_G_PER_KG = 1.6;
    private static final double FAT_SHARE_OF_KCAL = 0.25;
    private static final double MIN_FAT_G_PER_KG = 0.6;
    private static final double MIN_CARBS_G = 50;
    private static final double LOW_CARB_REST_DAY_G_PER_KG = 1.0;
    private static final double LOW_CARB_TRAINING_DAY_G_PER_KG = 1.5;
    private static final double SHIFT_KCAL_PER_KG = 2;
    private static final double MIN_PROTEIN_G_PER_MEAL = 25;
    private static final double FIBER_G_PER_1000_KCAL = 14;
    private static final double WATER_ML_PER_KG = 35;

    public MacroPlan calculate(MacroInput input) {
        double referenceKg = referenceWeightKg(input);
        Set<MacroFlag> flags = EnumSet.noneOf(MacroFlag.class);

        Macros trainingDay;
        Macros restDay;
        if (input.carbStyle() == CarbStyle.LOW_CARB) {
            DayCalories days = lowCarbDayCalories(input, referenceKg, flags);
            trainingDay = lowCarbDay(days.training(), referenceKg, LOW_CARB_TRAINING_DAY_G_PER_KG);
            restDay = lowCarbDay(days.rest(), referenceKg, LOW_CARB_REST_DAY_G_PER_KG);
        } else {
            trainingDay = balancedDay(input.targetKcal(), referenceKg, flags);
            restDay = trainingDay;
        }

        MealGuide perMeal = mealGuide(input, trainingDay, flags);
        return new MacroPlan(referenceKg, trainingDay.rounded(), restDay.rounded(), perMeal,
                fiberG(input.targetKcal()), waterMl(input.weightKg()), flags);
    }

    /** MAC-1: above BMI 25, use the weight at BMI 25. */
    private static double referenceWeightKg(MacroInput input) {
        double heightM = input.heightCm() / 100;
        return Math.min(input.weightKg(), REFERENCE_BMI * heightM * heightM);
    }

    /** MAC-2 to MAC-5. */
    private static Macros balancedDay(double kcal, double referenceKg, Set<MacroFlag> flags) {
        double fatG = Math.max(FAT_SHARE_OF_KCAL * kcal / KCAL_PER_G_FAT, MIN_FAT_G_PER_KG * referenceKg);
        Macros day = Macros.withCarbsAsRemainder(kcal, PROTEIN_G_PER_KG * referenceKg, fatG);
        if (day.carbsG() < MIN_CARBS_G) {
            day = Macros.withCarbsAsRemainder(kcal, REDUCED_PROTEIN_G_PER_KG * referenceKg, fatG);
        }
        if (day.carbsG() < MIN_CARBS_G) {
            flags.add(MacroFlag.LOW_CARB);
        }
        return day;
    }

    /** MAC-8: carbs fixed per kg, fat is the remainder but never below its minimum. */
    private static Macros lowCarbDay(double kcal, double referenceKg, double carbsGPerKg) {
        double proteinG = PROTEIN_G_PER_KG * referenceKg;
        double carbsG = carbsGPerKg * referenceKg;
        double remainderFatG = (kcal - proteinG * KCAL_PER_G_PROTEIN - carbsG * KCAL_PER_G_CARBS) / KCAL_PER_G_FAT;
        double fatG = Math.max(remainderFatG, MIN_FAT_G_PER_KG * referenceKg);
        return new Macros(kcal, proteinG, fatG, carbsG);
    }

    /** MAC-9 and MAC-10: move kcal to training days unless rest days would fall below the floor. */
    private static DayCalories lowCarbDayCalories(MacroInput input, double referenceKg, Set<MacroFlag> flags) {
        double shiftKcal = SHIFT_KCAL_PER_KG * referenceKg;
        double trainingKcal = input.targetKcal() + shiftKcal;
        double restKcal = input.targetKcal() - input.trainingDaysPerWeek() * shiftKcal / input.restDaysPerWeek();
        if (restKcal < input.sex().calorieFloorKcal()) {
            flags.add(MacroFlag.SHIFT_LIMITED);
            return new DayCalories(input.targetKcal(), input.targetKcal());
        }
        return new DayCalories(trainingKcal, restKcal);
    }

    /** MAC-6. */
    private static MealGuide mealGuide(MacroInput input, Macros day, Set<MacroFlag> flags) {
        double proteinPerMeal = day.proteinG() / input.mealsPerDay();
        if (proteinPerMeal < MIN_PROTEIN_G_PER_MEAL) {
            flags.add(MacroFlag.LOW_PROTEIN_MEAL);
        }
        double kcalPerMeal = (double) input.targetKcal() / input.mealsPerDay();
        return new MealGuide(Rounding.toTenths(kcalPerMeal), Rounding.toTenths(proteinPerMeal));
    }

    /** MAC-7. */
    private static int fiberG(int targetKcal) {
        return Rounding.halfAwayFromZero(FIBER_G_PER_1000_KCAL * targetKcal / 1000);
    }

    /** MAC-7. */
    private static int waterMl(double weightKg) {
        return Rounding.halfAwayFromZero(WATER_ML_PER_KG * weightKg);
    }

    private record DayCalories(double training, double rest) {
    }

    /** Unrounded grams for one day; rounding happens only in {@link #rounded()}. */
    private record Macros(double kcal, double proteinG, double fatG, double carbsG) {

        static Macros withCarbsAsRemainder(double kcal, double proteinG, double fatG) {
            double carbsG = (kcal - proteinG * KCAL_PER_G_PROTEIN - fatG * KCAL_PER_G_FAT) / KCAL_PER_G_CARBS;
            return new Macros(kcal, proteinG, fatG, carbsG);
        }

        DayMacros rounded() {
            return new DayMacros(Rounding.toNearestTen(kcal), Rounding.halfAwayFromZero(proteinG),
                    Rounding.halfAwayFromZero(fatG), Rounding.halfAwayFromZero(carbsG));
        }
    }
}
