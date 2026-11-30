package com.pftapp.domain.food;

import com.pftapp.domain.onboarding.Allergen;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** The made-up sample library M1 to M5 of the rules spec (MEAL). Not nutrition facts. */
final class SampleMeals {

    static final Food OATS = food("oats", FoodCategory.GRAINS, Allergen.GLUTEN);
    static final Food YOGURT = food("yogurt", FoodCategory.DAIRY, Allergen.LACTOSE);
    static final Food PLUM = food("plum", FoodCategory.FRUIT);
    static final Food CHICKEN = food("chicken-breast", FoodCategory.POULTRY);
    static final Food RICE = food("rice-white", FoodCategory.GRAINS);
    static final Food CANNED_TUNA = food("tuna-water", FoodCategory.FISH, Allergen.FISH);
    static final Food POTATO = food("potato", FoodCategory.VEGETABLES);
    static final Food EGG = food("egg", FoodCategory.EGGS, Allergen.EGGS);
    static final Food COTTAGE_CHEESE = food("cottage-cheese", FoodCategory.DAIRY, Allergen.LACTOSE);
    static final Food APPLE = food("apple", FoodCategory.FRUIT);
    static final Food PATTY = food("pljeskavica-raw", FoodCategory.RED_MEAT);
    static final Food FLATBREAD = food("lepinja", FoodCategory.GRAINS, Allergen.GLUTEN);

    static final MealOption M1 = meal("M1", 372, 30, 8, 45, OATS, YOGURT, PLUM);
    static final MealOption M2 = meal("M2", 595, 45, 15, 70, CHICKEN, RICE);
    static final MealOption M3 = meal("M3", 585, 40, 25, 50, CANNED_TUNA, POTATO, EGG);
    static final MealOption M4 = meal("M4", 267, 30, 3, 30, COTTAGE_CHEESE, APPLE);
    static final MealOption M5 = meal("M5", 618, 24, 26, 72, PATTY, FLATBREAD);

    static final List<MealOption> LIBRARY = List.of(M1, M2, M3, M4, M5);

    private SampleMeals() {
    }

    static Food food(String id, FoodCategory category, Allergen... allergens) {
        Set<Allergen> tags = allergens.length == 0 ? Set.of() : EnumSet.of(allergens[0], allergens);
        return new Food(id, id, id, category, new Nutrients(100, 10, 5, 5, 0), tags, Optional.empty(), "label:test");
    }

    static MealOption meal(String id, double kcal, double protein, double fat, double carbs, Food... foods) {
        return new MealOption(id, MealOrigin.RECIPE, id, id, EnumSet.allOf(MealType.class),
                new Nutrients(kcal, protein, fat, carbs, 0), List.of(foods));
    }

    static MealOption mine(MealOption meal) {
        return new MealOption(meal.id(), MealOrigin.MY_MEAL, meal.nameSr(), meal.nameEn(), meal.mealTypes(),
                meal.perServing(), meal.foods());
    }
}
