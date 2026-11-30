package com.pftapp.domain.food;

import com.pftapp.domain.Rounding;

import java.util.Comparator;
import java.util.List;
import java.util.function.Predicate;

/** MEAL-2, MEAL-6, MEAL-13 and SUG-3 to SUG-6. */
public final class MealSuggester {

    private static final int TOP = 5;
    private static final int CLOSEST = 3;
    private static final double SLOT_RANGE = 0.20;

    public Suggestions suggest(SuggestionRequest request) {
        List<MealOption> ofType = request.meals().stream().filter(meal -> meal.suits(request.type())).toList();
        List<SuggestedMeal> candidates = ofType.stream()
                .filter(request.filter()::passes)
                .map(meal -> tagged(meal, request))
                .sorted(order(request.target().lowCarb()))
                .toList();

        Predicate<MealOption> fitsRule = usesSlotBudget(request) ? inSlot(request) : fitsWhatIsLeft(request);
        List<SuggestedMeal> top = candidates.stream().filter(meal -> fitsRule.test(meal.option())).limit(TOP).toList();
        boolean noMatch = top.isEmpty();
        return new Suggestions(top, candidates, noMatch,
                noMatch ? closest(candidates, budget(request)) : List.of(),
                noMatch && ofType.stream().anyMatch(request.filter()::removedByDislikes));
    }

    /** SUG-3: MEAL-2 only while the day is empty, and never for snacks. */
    private static boolean usesSlotBudget(SuggestionRequest request) {
        return request.dayEmpty() && request.type() != MealType.SNACK;
    }

    private static double slotBudget(SuggestionRequest request) {
        return request.target().kcal() / request.mealsPerDay();
    }

    private static double kcalLeft(SuggestionRequest request) {
        return request.target().kcal() - request.dayTotal().kcal();
    }

    private static double budget(SuggestionRequest request) {
        return usesSlotBudget(request) ? slotBudget(request) : kcalLeft(request);
    }

    /** MEAL-2: within ±20% of the slot budget. */
    private static Predicate<MealOption> inSlot(SuggestionRequest request) {
        double budget = slotBudget(request);
        double low = Rounding.toTenths(budget * (1 - SLOT_RANGE));
        double high = Rounding.toTenths(budget * (1 + SLOT_RANGE));
        return meal -> meal.perServing().kcal() >= low && meal.perServing().kcal() <= high;
    }

    /** MEAL-6: at most what is left. */
    private static Predicate<MealOption> fitsWhatIsLeft(SuggestionRequest request) {
        double left = kcalLeft(request);
        return meal -> meal.perServing().kcal() <= left;
    }

    /** SUG-4, SUG-5. */
    private static SuggestedMeal tagged(MealOption meal, SuggestionRequest request) {
        double kcalOver = meal.perServing().kcal() - kcalLeft(request);
        double carbsLeft = request.target().carbsG() - request.dayTotal().carbsG();
        double carbsOver = request.target().lowCarb() ? meal.perServing().carbsG() - carbsLeft : 0;
        return new SuggestedMeal(meal, kcalOver <= 0,
                Math.max(0, Rounding.halfAwayFromZero(kcalOver)), Math.max(0, Rounding.halfAwayFromZero(carbsOver)));
    }

    /** SUG-5 (low carb, carbs that fit first), SUG-3 (mine first), then protein per 100 kcal, highest first. */
    private static Comparator<SuggestedMeal> order(boolean lowCarb) {
        Comparator<SuggestedMeal> byCarbs = Comparator.comparing(meal -> lowCarb && meal.carbsOver() > 0);
        return byCarbs
                .thenComparing(meal -> !meal.option().isMine())
                .thenComparing(meal -> -meal.option().perServing().proteinPer100Kcal())
                .thenComparing(meal -> meal.option().id());
    }

    /** MEAL-13: the meals closest in kcal to the budget. */
    private static List<SuggestedMeal> closest(List<SuggestedMeal> candidates, double budget) {
        return candidates.stream()
                .sorted(Comparator.comparing(meal -> Math.abs(meal.option().perServing().kcal() - budget)))
                .limit(CLOSEST)
                .toList();
    }
}
