package com.pftapp.adapters.persistence.meals;

import com.pftapp.adapters.persistence.TestDatabase;
import com.pftapp.adapters.persistence.account.JdbcUserAccounts;
import com.pftapp.application.account.UserId;
import com.pftapp.application.meals.DayKind;
import com.pftapp.application.meals.EntryKind;
import com.pftapp.application.meals.FoodEntry;
import com.pftapp.application.meals.IngredientRequest;
import com.pftapp.application.meals.MealTemplate;
import com.pftapp.application.meals.StoredMyMeal;
import com.pftapp.application.meals.TemplateEntry;
import com.pftapp.domain.account.EmailAddress;
import com.pftapp.domain.food.MealType;
import com.pftapp.domain.food.Nutrients;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class MealsPersistenceTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);
    private static final Nutrients OMELETTE = new Nutrients(420, 32, 28, 9, 2);

    private JdbcClient jdbc;
    private JdbcUserAccounts accounts;
    private UserId user;
    private UserId other;

    @BeforeEach
    void createUsers() {
        jdbc = TestDatabase.freshJdbcClient();
        accounts = new JdbcUserAccounts(jdbc);
        user = accounts.create(new EmailAddress("petar@mail.com"), "hash", Instant.now()).id();
        other = accounts.create(new EmailAddress("ana@mail.com"), "hash", Instant.now()).id();
    }

    @Test
    @DisplayName("DAY-1, DAY-4, DAT-9: entries keep their values, are read by date in the order added, changed and deleted")
    void foodEntries() {
        JdbcFoodEntries entries = new JdbcFoodEntries(jdbc);
        FoodEntry breakfast = entry(DAY, MealType.BREAKFAST, EntryKind.RECIPE, "protein-tortilla-eggs", 1);
        FoodEntry yogurt = entry(DAY, MealType.SNACK, EntryKind.FOOD, "greek-yogurt", 150);
        FoodEntry dayBefore = entry(DAY.minusDays(1), MealType.DINNER, EntryKind.MY_MEAL, "m1", 2);

        entries.save(user, breakfast);
        entries.save(user, yogurt);
        entries.save(user, dayBefore);
        assertThat(entries.between(user, DAY, DAY)).containsExactly(breakfast, yogurt);
        assertThat(entries.between(user, DAY.minusDays(1), DAY)).containsExactly(dayBefore, breakfast, yogurt);

        FoodEntry eaten = new FoodEntry(breakfast.id(), DAY, MealType.LUNCH, EntryKind.RECIPE, "protein-tortilla-eggs",
                breakfast.nameSr(), breakfast.nameEn(), 1.5, OMELETTE.times(1.5), true, false);
        entries.save(user, eaten);
        assertThat(entries.find(user, breakfast.id())).contains(eaten);

        entries.delete(user, yogurt.id());
        assertThat(entries.between(user, DAY, DAY)).containsExactly(eaten);
    }

    @Test
    @DisplayName("PRIV-01c, PRIV-01e: all of a user's entries, oldest day first, and none of another user's")
    void allEntries() {
        JdbcFoodEntries entries = new JdbcFoodEntries(jdbc);
        FoodEntry breakfast = entry(DAY, MealType.BREAKFAST, EntryKind.RECIPE, "protein-tortilla-eggs", 1);
        FoodEntry lastWeek = entry(DAY.minusDays(7), MealType.DINNER, EntryKind.FOOD, "greek-yogurt", 150);
        entries.save(user, breakfast);
        entries.save(user, lastWeek);
        entries.save(other, entry(DAY, MealType.LUNCH, EntryKind.FOOD, "greek-yogurt", 100));

        assertThat(entries.all(user)).containsExactly(lastWeek, breakfast);
    }

    @Test
    @DisplayName("DAT-9: another user can't read, change or delete an entry")
    void entriesArePrivate() {
        JdbcFoodEntries entries = new JdbcFoodEntries(jdbc);
        FoodEntry breakfast = entry(DAY, MealType.BREAKFAST, EntryKind.RECIPE, "protein-tortilla-eggs", 1);
        entries.save(user, breakfast);

        entries.save(other, new FoodEntry(breakfast.id(), DAY, MealType.DINNER, EntryKind.RECIPE, "x", "x", "x", 2,
                OMELETTE, true, false));
        entries.delete(other, breakfast.id());

        assertThat(entries.find(other, breakfast.id())).isEmpty();
        assertThat(entries.find(user, breakfast.id())).contains(breakfast);
    }

    @Test
    @DisplayName("MEAL-09a, DAT-9: my meals are saved with food ids and grams, replaced in place, listed in order and deleted")
    void myMeals() {
        JdbcMyMeals meals = new JdbcMyMeals(jdbc);
        StoredMyMeal tortilla = new StoredMyMeal("m1", "Moja tortilja", Set.of(MealType.BREAKFAST, MealType.DINNER),
                List.of(new IngredientRequest("tortilla-wheat", 60), new IngredientRequest("egg", 120)));
        StoredMyMeal salad = new StoredMyMeal("m2", "Salata", Set.of(MealType.LUNCH),
                List.of(new IngredientRequest("tuna-water", 80.5)));

        meals.save(user, tortilla);
        meals.save(user, salad);
        StoredMyMeal renamed = new StoredMyMeal("m1", "Tortilja", Set.of(MealType.SNACK), tortilla.ingredients());
        meals.save(user, renamed);

        assertThat(meals.all(user)).containsExactly(renamed, salad);
        assertThat(meals.find(user, "m2")).contains(salad);
        assertThat(meals.find(other, "m2")).isEmpty();

        meals.delete(user, "m1");
        assertThat(meals.all(user)).containsExactly(salad);
    }

    @Test
    @DisplayName("MEAL-10a, DAT-9: one template per day kind, replaced when saved again, and deleted")
    void templates() {
        JdbcMealTemplates templates = new JdbcMealTemplates(jdbc);
        TemplateEntry breakfast = new TemplateEntry(MealType.BREAKFAST, EntryKind.RECIPE, "protein-tortilla-eggs",
                "Tortilja", "Tortilla", 1, OMELETTE, false);
        TemplateEntry yogurt = new TemplateEntry(MealType.SNACK, EntryKind.FOOD, "greek-yogurt", "Jogurt", "Yogurt",
                150, new Nutrients(100, 15, 0.6, 6, 0), true);
        MealTemplate training = new MealTemplate(DayKind.TRAINING, List.of(breakfast));
        MealTemplate rest = new MealTemplate(DayKind.REST, List.of(breakfast, yogurt));

        templates.save(user, training);
        templates.save(user, rest);
        MealTemplate newTraining = new MealTemplate(DayKind.TRAINING, List.of(yogurt));
        templates.save(user, newTraining);

        assertThat(templates.all(user)).containsEntry(DayKind.TRAINING, newTraining).containsEntry(DayKind.REST, rest);
        assertThat(templates.all(other)).isEmpty();

        templates.delete(user, DayKind.REST);
        assertThat(templates.all(user)).containsOnlyKeys(DayKind.TRAINING);
    }

    @Test
    @DisplayName("MEAL-10b: the first mark of a day stays")
    void foodDays() {
        JdbcFoodDays days = new JdbcFoodDays(jdbc);
        assertThat(days.filledFromTemplate(user, DAY)).isEmpty();

        days.markStarted(user, DAY, true);
        days.markStarted(user, DAY, false);
        days.markStarted(user, DAY.plusDays(1), false);

        assertThat(days.filledFromTemplate(user, DAY)).contains(true);
        assertThat(days.filledFromTemplate(user, DAY.plusDays(1))).contains(false);
        assertThat(days.filledFromTemplate(other, DAY)).isEmpty();
    }

    @Test
    @DisplayName("DAT-2: food entries, my meals, templates and days go with the account")
    void deletedWithAccount() {
        new JdbcFoodEntries(jdbc).save(user, entry(DAY, MealType.LUNCH, EntryKind.FOOD, "egg", 100));
        new JdbcMyMeals(jdbc).save(user, new StoredMyMeal("m1", "Jaja", Set.of(MealType.LUNCH),
                List.of(new IngredientRequest("egg", 100))));
        new JdbcMealTemplates(jdbc).save(user, new MealTemplate(DayKind.REST, List.of()));
        new JdbcFoodDays(jdbc).markStarted(user, DAY, false);

        accounts.delete(user);

        for (String table : List.of("food_entry", "my_meal", "meal_template", "food_day")) {
            assertThat(jdbc.sql("SELECT count(*) FROM " + table).query(Long.class).single()).as(table).isZero();
        }
    }

    private static FoodEntry entry(LocalDate date, MealType type, EntryKind kind, String refId, double amount) {
        return new FoodEntry(UUID.randomUUID(), date, type, kind, refId, refId + " sr", refId + " en", amount, OMELETTE,
                false, false);
    }
}
