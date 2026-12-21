package com.pftapp.domain.food;

import com.pftapp.domain.Rounding;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.function.DoublePredicate;
import java.util.stream.DoubleStream;

/** DIN-1 to DIN-8: up to 3 dinners sized to what is left today, with a protein top-up when one helps. */
public final class DinnerHelper {

    private static final double LIGHT_BELOW_KCAL = 250;
    private static final double TOP_UP_PROTEIN_GAP = 10;
    private static final double TOP_UP_MIN_KCAL = 50;
    private static final double[] PORTIONS = {1.5, 1.25, 1.0, 0.75, 0.5};
    private static final int SHOWN = 3;
    private static final double EPSILON = 1e-9;

    public DinnerSuggestion suggest(DinnerRequest request) {
        LeftForDinner left = request.left();
        boolean lowCarb = request.target().lowCarb();
        if (left.kcal() <= 0) {
            return new DinnerSuggestion(DinnerStatus.AT_TARGET, left, lowCarb, List.of(), List.of());
        }
        TopUpFoods topUps = new TopUpFoods(request.topUpFoods(), request.filter(), lowCarb);
        List<SuggestedDinner> dinners = left.kcal() < LIGHT_BELOW_KCAL ? List.of() : dinners(request, left, topUps);
        if (!dinners.isEmpty()) {
            return new DinnerSuggestion(DinnerStatus.SUGGESTIONS, left, lowCarb, dinners, List.of());
        }
        List<TopUp> light = topUps.light(left);
        DinnerStatus status = light.isEmpty() ? DinnerStatus.NOTHING_FITS : DinnerStatus.LIGHT;
        return new DinnerSuggestion(status, left, lowCarb, List.of(), light);
    }

    /** DIN-2 to DIN-6. */
    private static List<SuggestedDinner> dinners(DinnerRequest request, LeftForDinner left, TopUpFoods topUps) {
        return request.meals().stream()
                .filter(meal -> meal.suits(MealType.DINNER))
                .filter(request.filter()::passes)
                .map(meal -> portioned(meal, left, request.target().lowCarb()))
                .flatMap(Optional::stream)
                .sorted(order(left))
                .limit(SHOWN)
                .map(dinner -> withTopUp(dinner, left, topUps))
                .toList();
    }

    /** DIN-3, DIN-5: the largest portion that fits; for low carb, else the largest that fits the kcal, tagged. */
    private static Optional<SuggestedDinner> portioned(MealOption meal, LeftForDinner left, boolean lowCarb) {
        Optional<Double> fitting = largestPortion(meal, servings -> fitsKcal(meal, servings, left)
                && (!lowCarb || fitsCarbs(meal, servings, left)));
        if (fitting.isPresent()) {
            return fitting.map(servings -> dinner(meal, servings, 0));
        }
        if (!lowCarb) {
            return Optional.empty();
        }
        return largestPortion(meal, servings -> fitsKcal(meal, servings, left)).map(servings -> dinner(meal, servings,
                Rounding.halfAwayFromZero(meal.perServing().carbsG() * servings - left.carbsG())));
    }

    private static Optional<Double> largestPortion(MealOption meal, DoublePredicate fits) {
        return DoubleStream.of(PORTIONS).filter(fits).boxed().findFirst();
    }

    private static boolean fitsKcal(MealOption meal, double servings, LeftForDinner left) {
        return meal.perServing().kcal() * servings <= left.kcal() + EPSILON;
    }

    private static boolean fitsCarbs(MealOption meal, double servings, LeftForDinner left) {
        return meal.perServing().carbsG() * servings <= left.carbsG() + EPSILON;
    }

    private static SuggestedDinner dinner(MealOption meal, double servings, int carbsOver) {
        return new SuggestedDinner(meal, servings, meal.perServing().times(servings), carbsOver, List.of());
    }

    /** DIN-5 (over the carbs last), DIN-4: protein covered, then kcal, highest first, then by name. */
    private static Comparator<SuggestedDinner> order(LeftForDinner left) {
        return Comparator.comparing((SuggestedDinner dinner) -> dinner.carbsOver() > 0)
                .thenComparing(Comparator.comparingDouble((SuggestedDinner dinner) -> proteinCovered(dinner, left)).reversed())
                .thenComparing(Comparator.comparingDouble((SuggestedDinner dinner) -> dinner.nutrients().kcal()).reversed())
                .thenComparing(dinner -> dinner.option().nameEn())
                .thenComparing(dinner -> dinner.option().id());
    }

    private static double proteinCovered(SuggestedDinner dinner, LeftForDinner left) {
        return Math.max(0, Math.min(dinner.nutrients().proteinG(), left.proteinG()));
    }

    /** DIN-6: a top-up when more than 10 g of protein and at least 50 kcal are left; never for a dinner over the carbs. */
    private static SuggestedDinner withTopUp(SuggestedDinner dinner, LeftForDinner left, TopUpFoods topUps) {
        LeftForDinner room = left.minus(dinner.nutrients());
        boolean helps = dinner.carbsOver() == 0 && room.proteinG() > TOP_UP_PROTEIN_GAP + EPSILON
                && room.kcal() >= TOP_UP_MIN_KCAL - EPSILON;
        if (!helps) {
            return dinner;
        }
        return new SuggestedDinner(dinner.option(), dinner.servings(), dinner.nutrients(), 0, topUps.forDinner(room));
    }
}
