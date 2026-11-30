package com.pftapp.domain.onboarding;

import com.pftapp.domain.calories.CalorieCalculator;
import com.pftapp.domain.calories.CalorieTarget;
import com.pftapp.domain.calories.GoalDateEstimator;
import com.pftapp.domain.macros.CarbStyle;
import com.pftapp.domain.macros.MacroCalculator;
import com.pftapp.domain.macros.MacroInput;
import com.pftapp.domain.profile.Profile;

import java.time.LocalDate;

/**
 * Runs the CAL and MAC rules on the answers (PRF-00e, PRF-02a). Needs body data and a goal.
 * Before the food step is answered, macros use the defaults: balanced, 4 meals (MAC-6, MAC-8).
 */
public class TargetsCalculator {

    private static final int DEFAULT_MEALS_PER_DAY = 4;

    private final CalorieCalculator calories = new CalorieCalculator();
    private final GoalDateEstimator goalDates = new GoalDateEstimator();
    private final MacroCalculator macros = new MacroCalculator();

    public PlanTargets calculate(Answers answers, LocalDate planDate) {
        return calculate(answers, planDate, 0);
    }

    /** PROG-04b: the CAL target plus the accepted check-in changes, never below the CAL-4 floor. */
    public PlanTargets calculate(Answers answers, LocalDate planDate, int acceptedKcalChange) {
        GoalChoice goal = answers.goal().orElseThrow(() -> new IllegalStateException("Goal is not answered"));
        Profile profile = ProfileAssembler.assemble(answers, planDate);
        CalorieTarget target = calories.calculate(profile, goal.pace()).adjustedBy(acceptedKcalChange, profile.sex().calorieFloorKcal());
        return new PlanTargets(
                target.targetKcal(),
                target.expectedWeeklyLossKg(),
                goalDates.estimate(profile, target, planDate),
                target.flags(),
                macros.calculate(macroInput(answers, profile, target)));
    }

    private static MacroInput macroInput(Answers answers, Profile profile, CalorieTarget target) {
        int mealsPerDay = answers.food().map(FoodChoice::mealsPerDay).orElse(DEFAULT_MEALS_PER_DAY);
        CarbStyle carbStyle = answers.food().map(FoodChoice::carbStyle).orElse(CarbStyle.BALANCED);
        return new MacroInput(target.targetKcal(), profile.sex(), profile.heightCm(), profile.weightKg(), carbStyle,
                profile.daysPerWeek(), mealsPerDay);
    }
}
