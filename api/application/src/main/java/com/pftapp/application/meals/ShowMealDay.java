package com.pftapp.application.meals;

import com.pftapp.application.account.UserId;
import com.pftapp.domain.food.DayCheck;
import com.pftapp.domain.food.DayTarget;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.MealDays;
import com.pftapp.domain.food.MealSlots;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;
import com.pftapp.domain.onboarding.FoodChoice;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

/** The Meals screen for one day (MEAL-02a, MEAL-03c, DAY-2), filled from a template the first time (MEAL-10b). */
public class ShowMealDay {

    private final MealData data;
    private final FoodEntryStore entries;
    private final MealTemplateStore templates;
    private final FoodDayStore days;

    public ShowMealDay(MealData data, FoodEntryStore entries, MealTemplateStore templates, FoodDayStore days) {
        this.data = data;
        this.entries = entries;
        this.templates = templates;
        this.days = days;
    }

    public MealDayView day(UserId userId, LocalDate date) {
        UserMeals user = data.load(userId);
        Dates.requirePlannable(date, data.today());
        DayKind kind = data.dayKind(userId, date);
        Optional<MealTemplate> template = Optional.ofNullable(templates.all(userId).get(kind));
        template.ifPresent(found -> fillOnce(userId, date, found));

        List<FoodEntry> dayEntries = entries.between(userId, date, date);
        DayTarget target = MealData.target(user, kind);
        List<MealType> slots = MealSlots.forMealsPerDay(user.food().mealsPerDay());
        return new MealDayView(date, data.today(), kind, target, slots,
                DayCheck.of(target, total(dayEntries, false), completeness(date, slots, dayEntries)),
                EatenTotals.of(total(dayEntries, true)),
                dayEntries,
                days.filledFromTemplate(userId, date).orElse(false),
                template.isPresent(),
                filters(user.food()));
    }

    /** POL-1: every slot has an entry (repeated slots need as many), or the day has passed. */
    private DayCheck.Completeness completeness(LocalDate date, List<MealType> slots, List<FoodEntry> dayEntries) {
        boolean passed = date.isBefore(data.today());
        boolean allSlotsFilled = slots.stream().distinct()
                .allMatch(slot -> count(dayEntries.stream().map(FoodEntry::mealType), slot) >= count(slots.stream(), slot));
        return passed || allSlotsFilled ? DayCheck.Completeness.COMPLETE : DayCheck.Completeness.OPEN;
    }

    private static long count(Stream<MealType> types, MealType wanted) {
        return types.filter(wanted::equals).count();
    }

    static Nutrients total(List<FoodEntry> dayEntries, boolean eatenOnly) {
        return dayEntries.stream()
                .filter(entry -> !eatenOnly || entry.eaten())
                .map(FoodEntry::nutrients)
                .reduce(Nutrients.NONE, Nutrients::plus);
    }

    /** MEAL-10b: from today onward, a day that never had entries gets the template's meals as planned. */
    private void fillOnce(UserId userId, LocalDate date, MealTemplate template) {
        boolean fillable = !date.isBefore(data.today()) && days.filledFromTemplate(userId, date).isEmpty()
                && entries.between(userId, date, date).isEmpty() && !template.entries().isEmpty();
        if (!fillable) {
            return;
        }
        template.entries().forEach(entry -> entries.save(userId, new FoodEntry(UUID.randomUUID(), date, entry.mealType(),
                entry.kind(), entry.refId(), entry.nameSr(), entry.nameEn(), entry.amount(), entry.nutrients(), false,
                entry.allergenWarning())));
        days.markStarted(userId, date, true);
    }

    private FilterSummary filters(FoodChoice food) {
        return new FilterSummary(food.dietType(), food.allergies(), food.dislikedGroups(), foods(food.dislikedFoods()),
                foods(food.exceptions()));
    }

    private List<Food> foods(Set<String> ids) {
        return data.catalogue().all().stream().filter(food -> ids.contains(food.id())).toList();
    }

    /** DAY-3. */
    static final class Dates {

        private Dates() {
        }

        static void requirePlannable(LocalDate date, LocalDate today) {
            if (!MealDays.canPlan(date, today)) {
                throw new MealInvalidException(new MealProblem(MealRule.DATE_OUT_OF_RANGE, "date"));
            }
        }

        static void requireEatable(LocalDate date, LocalDate today, boolean eaten) {
            requirePlannable(date, today);
            if (eaten && !MealDays.canEat(date, today)) {
                throw new MealInvalidException(new MealProblem(MealRule.DATE_IN_FUTURE, "eaten"));
            }
        }
    }
}
