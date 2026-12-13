package com.pftapp.application.meals;

import com.pftapp.application.account.InvalidInputException;
import com.pftapp.application.account.UserId;
import com.pftapp.application.testing.TestApplication;
import com.pftapp.application.testing.TestUsers;
import com.pftapp.domain.food.Food;
import com.pftapp.domain.food.FoodCategory;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.MyFood;
import com.pftapp.domain.food.MyFoodNutrients;
import com.pftapp.domain.food.MyFoodSource;
import com.pftapp.domain.onboarding.Allergen;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

class MyFoodsTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 1);
    private static final String BARCODE = "8600043003055";
    private static final MyFoodNutrients TORTILLA = new MyFoodNutrients(250, 32, 12, 3.2,
            OptionalDouble.empty(), OptionalDouble.of(3.2), OptionalDouble.of(7.5), OptionalDouble.of(1.1));
    private static final MyFoodNutrients DOES_NOT_ADD_UP = new MyFoodNutrients(400, 32, 12, 3.2,
            OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());

    private final TestApplication app = new TestApplication();
    private final UserId user = TestUsers.onboarded(app, "petar@mail.com");

    private static MyFoodRequest request(String name, MyFoodNutrients values, Optional<String> barcode, boolean confirmedOdd) {
        return new MyFoodRequest(name, values, OptionalDouble.of(40), barcode, FoodCategory.GRAINS, Set.of(Allergen.GLUTEN),
                MyFoodSource.SCAN, confirmedOdd);
    }

    private MyFood addTortilla() {
        return app.myFoods.add(user, request("Proteinska tortilja", TORTILLA, Optional.of(BARCODE), false));
    }

    @Test
    @DisplayName("UFD-1: a saved my food keeps its values, serving, barcode, group, allergens and source")
    void ufd1() {
        MyFood saved = addTortilla();

        assertThat(app.myFoods.list(user)).containsExactly(saved);
        assertThat(saved.name()).isEqualTo("Proteinska tortilja");
        assertThat(saved.per100g()).isEqualTo(TORTILLA);
        assertThat(saved.servingG()).hasValue(40);
        assertThat(saved.barcode()).map(code -> code.value()).contains(BARCODE);
        assertThat(saved.group()).isEqualTo(FoodCategory.GRAINS);
        assertThat(saved.allergens()).containsExactly(Allergen.GLUTEN);
        assertThat(saved.source()).isEqualTo(MyFoodSource.SCAN);
    }

    @Test
    @DisplayName("UFD-1a: a bad barcode is refused")
    void ufd1a() {
        assertThatThrownBy(() -> app.myFoods.add(user, request("Tortilja", TORTILLA, Optional.of("8600043003051"), false)))
                .isInstanceOfSatisfying(InvalidInputException.class,
                        error -> assertThat(error.problems()).extracting(problem -> problem.field()).containsExactly("barcode"));
    }

    @Test
    @DisplayName("UFD-2: broken number rules are refused with the field names")
    void ufd2() {
        MyFoodNutrients negative = new MyFoodNutrients(250, -1, 12, 3.2,
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());

        assertThatThrownBy(() -> app.myFoods.add(user, request("", negative, Optional.empty(), false)))
                .isInstanceOfSatisfying(InvalidInputException.class, error -> assertThat(error.problems())
                        .extracting(problem -> problem.field()).containsExactlyInAnyOrder("name", "proteinG"));
    }

    @Test
    @DisplayName("UFD-2a: numbers that don't add up save only when confirmed")
    void ufd2a() {
        assertThatThrownBy(() -> app.myFoods.add(user, request("Tortilja", DOES_NOT_ADD_UP, Optional.empty(), false)))
                .isInstanceOf(FoodEnergyMismatchException.class);
        assertThat(app.myFoods.list(user)).isEmpty();

        MyFood saved = app.myFoods.add(user, request("Tortilja", DOES_NOT_ADD_UP, Optional.empty(), true));

        assertThat(app.myFoods.list(user)).containsExactly(saved);
    }

    @Test
    @DisplayName("UFD-3: food search shows my foods first, then the catalogue, 20 in all")
    void ufd3Search() {
        MyFood mine = app.myFoods.add(user, request("Tortilja moja", TORTILLA, Optional.empty(), false));

        List<Food> found = app.findFoods.search(user, "tortilj");

        assertThat(found.getFirst().id()).isEqualTo(mine.foodId());
        assertThat(found).extracting(Food::id).contains("protein-tortilla");
        assertThat(app.findFoods.search(user, "a")).isEmpty();
        assertThat(app.findFoods.search(user, "sir").size()).isLessThanOrEqualTo(20);
    }

    @Test
    @DisplayName("UFD-3: my foods are found by id, with catalogue foods, in the order asked")
    void ufd3ByIds() {
        MyFood mine = addTortilla();

        assertThat(app.findFoods.byIds(user, List.of("egg", mine.foodId(), "my:unknown")))
                .extracting(Food::id).containsExactly("egg", mine.foodId());
    }

    @Test
    @DisplayName("UFD-3: a my food is logged in grams like a catalogue food")
    void ufd3Log() {
        MyFood mine = addTortilla();

        FoodEntry entry = app.logFood.add(user, TODAY, new EntryRequest(MealType.BREAKFAST, EntryKind.FOOD, mine.foodId(), 50, true));

        assertThat(entry.nameSr()).isEqualTo("Proteinska tortilja");
        assertThat(entry.nutrients().kcal()).isCloseTo(125, within(0.001));
        assertThat(entry.allergenWarning()).isFalse();
    }

    @Test
    @DisplayName("UFD-3: a my food can be an ingredient of my meals")
    void ufd3MyMeal() {
        MyFood mine = addTortilla();

        MyMealView meal = app.myMeals.add(user, new MyMealRequest("Doručak", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest(mine.foodId(), 60), new IngredientRequest("egg", 100))));

        assertThat(app.myMeals.list(user)).extracting(MyMealView::id).containsExactly(meal.id());
        assertThat(meal.perServing().kcal()).isGreaterThan(150);
    }

    @Test
    @DisplayName("UFD-4: an edit changes the food but not the days already logged")
    void ufd4() {
        MyFood mine = addTortilla();
        FoodEntry entry = app.logFood.add(user, TODAY, new EntryRequest(MealType.BREAKFAST, EntryKind.FOOD, mine.foodId(), 100, true));

        MyFoodNutrients lighter = new MyFoodNutrients(200, 30, 8, 3,
                OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty(), OptionalDouble.empty());
        MyFood changed = app.myFoods.change(user, mine.id(), request("Tortilja light", lighter, Optional.of(BARCODE), false));

        assertThat(changed.id()).isEqualTo(mine.id());
        assertThat(app.myFoods.list(user)).containsExactly(changed);
        assertThat(app.showMealDay.day(user, TODAY).entries()).singleElement()
                .extracting(FoodEntry::nutrients).isEqualTo(entry.nutrients());
    }

    @Test
    @DisplayName("UFD-4a: a delete keeps logged days")
    void ufd4a() {
        MyFood mine = addTortilla();
        app.logFood.add(user, TODAY, new EntryRequest(MealType.BREAKFAST, EntryKind.FOOD, mine.foodId(), 100, true));

        app.myFoods.delete(user, mine.id());

        assertThat(app.myFoods.list(user)).isEmpty();
        assertThat(app.showMealDay.day(user, TODAY).entries()).hasSize(1);
    }

    @Test
    @DisplayName("UFD-4a: deleting a food one of my meals uses is refused, naming the meal")
    void ufd4aInUse() {
        MyFood mine = addTortilla();
        app.myMeals.add(user, new MyMealRequest("Breakfast wrap", Set.of(MealType.BREAKFAST),
                List.of(new IngredientRequest(mine.foodId(), 60))));

        assertThatThrownBy(() -> app.myFoods.delete(user, mine.id()))
                .isInstanceOfSatisfying(MyFoodInUseException.class,
                        error -> assertThat(error.mealNames()).containsExactly("Breakfast wrap"));
        assertThat(app.myFoods.list(user)).containsExactly(mine);
    }

    @Test
    @DisplayName("UFD-5: a barcode is unique among my foods")
    void ufd5() {
        addTortilla();

        assertThatThrownBy(() -> app.myFoods.add(user, request("Druga", TORTILLA, Optional.of(BARCODE), false)))
                .isInstanceOf(BarcodeTakenException.class);
    }

    @Test
    @DisplayName("UFD-5: editing a food may keep its own barcode")
    void ufd5Own() {
        MyFood mine = addTortilla();

        assertThat(app.myFoods.change(user, mine.id(), request("Tortilja", TORTILLA, Optional.of(BARCODE), false)).barcode())
                .isPresent();
    }

    @Test
    @DisplayName("UFD-6: another user can't see, find, log, edit or delete my foods")
    void ufd6() {
        MyFood mine = addTortilla();
        UserId other = TestUsers.onboarded(app, "drug@mail.com");

        assertThat(app.myFoods.list(other)).isEmpty();
        assertThat(app.findFoods.search(other, "Proteinska")).extracting(Food::id).doesNotContain(mine.foodId());
        assertThat(app.findFoods.byIds(other, List.of(mine.foodId()))).isEmpty();
        assertThatThrownBy(() -> app.logFood.add(other, TODAY, new EntryRequest(MealType.LUNCH, EntryKind.FOOD, mine.foodId(), 50, false)))
                .isInstanceOf(MealInvalidException.class);
        assertThatThrownBy(() -> app.myFoods.change(other, mine.id(), request("X", TORTILLA, Optional.empty(), false)))
                .isInstanceOf(MealItemNotFoundException.class);
        assertThatThrownBy(() -> app.myFoods.delete(other, mine.id())).isInstanceOf(MealItemNotFoundException.class);
        assertThat(app.myFoods.add(other, request("Tortilja", TORTILLA, Optional.of(BARCODE), false))).isNotNull();
    }

    @Test
    @DisplayName("UFD-7: the list is sorted by name")
    void ufd7() {
        app.myFoods.add(user, request("Zelena", TORTILLA, Optional.empty(), false));
        app.myFoods.add(user, request("ajvar", TORTILLA, Optional.empty(), false));

        assertThat(app.myFoods.list(user)).extracting(MyFood::name).containsExactly("ajvar", "Zelena");
    }

    @Test
    @DisplayName("UFD-8: at most 500 my foods")
    void ufd8() {
        for (int i = 0; i < 500; i++) {
            app.myFoodStore.save(user, new MyFood("f" + i, "Food " + i, TORTILLA, OptionalDouble.empty(), Optional.empty(),
                    FoodCategory.OTHER, Set.of(), MyFoodSource.MANUAL));
        }

        assertThatThrownBy(() -> app.myFoods.add(user, request("One more", TORTILLA, Optional.empty(), false)))
                .isInstanceOf(MyFoodsLimitException.class);
    }
}
